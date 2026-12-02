-- Table layout for small screens. Registered in _quarto.yml at post-render: earlier,
-- Quarto's project link resolver rebuilds any table whose cells hold a link and
-- drops the classes and attributes added here, so those tables never stacked.

--- Is a cell's text a number, a measurement or a dash rather than prose?
local function looks_numeric(text)
  local t = text:gsub("^%s+", ""):gsub("%s+$", "")
  if t == "" or t == "—" or t == "–" or t == "-" then return true end
  -- Lua patterns match bytes, so compare multi-byte prefixes as whole strings.
  for _, prefix in ipairs({ "≥", "≤", "≈", "−", "±", "~", "<", ">", "+", "-" }) do
    if t:sub(1, #prefix) == prefix then t = t:sub(#prefix + 1):gsub("^%s+", ""); break end
  end
  t = t:gsub("%s*%(.*%)$", ""):gsub("%s*±.*$", "")
  return t:match("^%d[%d.,]*%%?%s*%S*$") ~= nil and #t <= 24
end

--- Add HTML break opportunities after internal path and name separators in
-- inline code of at least 14 bytes. Code without an eligible separator is unchanged.
-- @param contents pandoc.Blocks Table cell contents.
-- @return pandoc.Blocks Split code retains classes and attributes; its identifier
--   is retained only on the first fragment.
local function split_long_code(contents)
  return contents:walk {
    Code = function(code)
      local text, attr = code.text, code.attr
      if #text < 14 then return nil end
      -- Whitespace already gives the line breaker opportunities. Splitting a
      -- command at flag separators can leave a fragment ending in a preserved
      -- space, which overflows narrow table cells.
      if text:find("%s") then return nil end
      -- Collect positions just after separators, skipping runs so each break
      -- lands on the end of the longest separator run.
      local parts = {}
      local from = 1
      for i = 2, #text - 1 do
        local c = text:sub(i, i)
        local next_c = text:sub(i + 1, i + 1)
        if (c == "/" or c == "-" or c == "_" or c == ".") and next_c ~= c
          and next_c ~= "/" and next_c ~= "-" and next_c ~= "_" and next_c ~= "." then
          parts[#parts + 1] = text:sub(from, i)
          from = i + 1
        end
      end
      parts[#parts + 1] = text:sub(from)
      if #parts < 2 then return nil end
      local out = {}
      for j, part in ipairs(parts) do
        if j > 1 then out[#out + 1] = pandoc.RawInline("html", "<wbr>") end
        local fragment_attr = pandoc.Attr(j == 1 and attr.identifier or "", attr.classes, attr.attributes)
        out[#out + 1] = pandoc.Code(part, fragment_attr)
      end
      return out
    end,
  }
end

--- Mark tables selected for stacking and label body cells with their column names.
-- On small screens styles.css shows their rows as labelled blocks. Wide or short
-- numeric tables can also be selected. Explicit roles preserve table semantics
-- when table parts are restyled as blocks. Long code in the last header row and
-- body cells gains break opportunities even when the table is not selected.
-- @param tbl pandoc.Table
-- @return pandoc.Table|nil The modified table if selected, otherwise nil.
local function stack_table(tbl)
  local head_rows = tbl.head and tbl.head.rows or {}
  if #head_rows == 0 then return nil end
  local labels = {}
  for i, cell in ipairs(head_rows[#head_rows].cells) do
    labels[i] = pandoc.utils.stringify(cell.contents)
  end
  for _, cell in ipairs(head_rows[#head_rows].cells) do
    cell.contents = split_long_code(cell.contents)
  end
  local cells, numeric, longest, total, has_code = 0, 0, 0, 0, false
  local col_max, col_numeric, col_cells = {}, {}, {}
  for _, body in ipairs(tbl.bodies) do
    for _, row in ipairs(body.body) do
      for i, cell in ipairs(row.cells) do
        cell.contents = split_long_code(cell.contents)
        local text = pandoc.utils.stringify(cell.contents)
        longest = math.max(longest, #text)
        pandoc.walk_block(pandoc.Div(cell.contents), { Code = function() has_code = true end })
        if i > 1 then
          local is_num = looks_numeric(text)
          cells = cells + 1
          total = total + #text
          if is_num then numeric = numeric + 1 end
          col_max[i] = math.max(col_max[i] or 0, #text)
          col_cells[i] = (col_cells[i] or 0) + 1
          col_numeric[i] = (col_numeric[i] or 0) + (is_num and 1 or 0)
        end
      end
    end
  end
  if cells == 0 then return nil end
  -- A prose column (mostly words, some long entries) needs the full width on a phone.
  -- 45+ characters is already two or more wrapped lines inside a grid column on a
  -- phone, so the column stops being a figure-comparison cell there.
  local prose_column = false
  for i, n in pairs(col_cells) do
    if col_numeric[i] / n < 0.5 and col_max[i] >= 45 then prose_column = true end
  end
  -- The same for the row-label column, which the loop above skips: a row label of
  -- 12+ characters ("Random forest", "Other employment", a model name) cannot be
  -- read without awkward wrapping inside one narrow cell of a four-plus-column
  -- grid on a phone, so the table stacks and the label gets the full width.
  local first_max = 0
  for _, body in ipairs(tbl.bodies) do
    for _, row in ipairs(body.body) do
      local cell = row.cells[1]
      if cell then first_max = math.max(first_max, #pandoc.utils.stringify(cell.contents)) end
    end
  end
  local long_row_label = first_max >= 12 and #labels >= 4
  -- A grid of only one or two rows is not a comparable surface worth scrolling
  -- sideways for: each row reads as a block of labelled figures, the way the
  -- stacked rows above it do. Four or more columns need this more than the
  -- narrow three-column key tables, which already fit.
  local body_rows = 0
  for _, body in ipairs(tbl.bodies) do body_rows = body_rows + #body.body end
  local squat_grid = body_rows <= 2 and #labels >= 4
  -- A five-plus-column grid cannot give a phone five readable figures in one view:
  -- its columns end up 55-60 px wide no matter how the type is trimmed, so it
  -- scrolls or clips on every narrow screen. Stacked rows carry all the figures.
  local wide_grid = #labels >= 5 and body_rows >= 3
  -- Mostly numeric cells (the "wordy" test) that also carry some long entries read
  -- as a grid; anything else compares better stacked.
  local wordy = numeric / cells < 0.5
    and (longest >= 40 or total / cells >= 20 or #labels >= 4 or has_code)
  if not (prose_column or wordy or long_row_label or squat_grid or wide_grid) then return nil end
  tbl.attr.classes:insert("stack")
  tbl.attr.attributes["role"] = "table"
  for _, row in ipairs(head_rows) do
    row.attr.attributes["role"] = "row"
    for _, cell in ipairs(row.cells) do cell.attr.attributes["role"] = "columnheader" end
  end
  for _, body in ipairs(tbl.bodies) do
    for _, row in ipairs(body.body) do
      row.attr.attributes["role"] = "row"
      for i, cell in ipairs(row.cells) do
        cell.attr.attributes["role"] = "cell"
        if labels[i] and labels[i] ~= "" then cell.attr.attributes["data-label"] = labels[i] end
        -- Figures read best on one line: label on the left, value on the right.
        if i > 1 and looks_numeric(pandoc.utils.stringify(cell.contents)) then cell.attr.classes:insert("num") end
      end
    end
  end
  -- In stacked rows the bold first cell doubles as the row heading, which reads
  -- fine when it names a thing (a model, a cluster) but hides the column's meaning
  -- when it is a full claim ("The pilot supports X"). Long first-cell prose gets
  -- its column label shown above it, the way every other stacked cell is labelled.
  if first_max >= 40 then
    tbl.attr.attributes["data-prose-rows"] = "true"
  end
  return tbl
end

--- Drop column widths that split a table evenly. Pandoc turns the dash counts of a
-- pipe table's separator row into widths once a row is long, so "|---|---|" gives every
-- column the same share whatever it holds. An alignment colon counts as a dash, so
-- "|---|---:|" splits evenly too, just one character apart (3:4). The browser then sizes
-- those columns by their content instead. Uneven widths were set on purpose and are kept,
-- and so are two even columns: a two-column table here sets one list against another
-- (supported / not).
-- @param tbl pandoc.Table
-- @return boolean True if the widths were reset.
local function drop_equal_widths(tbl)
  if #tbl.colspecs < 3 then return false end
  local least = nil
  for _, spec in ipairs(tbl.colspecs) do
    local width = spec[2]
    if type(width) ~= "number" or width <= 0 then return false end
    least = math.min(least or width, width)
  end
  -- Every column is d dashes plus at most two colons, for one run length d of three or more.
  local even = false
  for d = 3, 8 do
    local fits = true
    for _, spec in ipairs(tbl.colspecs) do
      local extra = spec[2] / least * d - d
      local near = math.floor(extra + 0.5)
      if near < 0 or near > 2 or math.abs(extra - near) > 0.02 then fits = false break end
    end
    if fits then even = true break end
  end
  if not even then return false end
  for i, spec in ipairs(tbl.colspecs) do tbl.colspecs[i] = { spec[1], nil } end
  return true
end

--- Keep short hyphenated tokens on one line. A browser may break after any hyphen,
-- so in a narrow column a date (2026-02-15), a case number or a tally (6-1-0) is
-- split at its hyphens ("2026-02-" over "15") long before a wrap is needed. Body
-- cells whose whole text is one such token (a digit and a hyphen between two letters
-- or digits; not a hyphenated word or a negative number) get the class "whole", which styles.css
-- sets to nowrap. Code is left to split_long_code, which adds its own breaks.
-- @param tbl pandoc.Table
-- @return boolean True if any cell was marked.
local function keep_tokens_whole(tbl)
  local marked = false
  for _, body in ipairs(tbl.bodies) do
    for _, row in ipairs(body.body) do
      for _, cell in ipairs(row.cells) do
        local text = pandoc.utils.stringify(cell.contents)
        local has_code = false
        pandoc.walk_block(pandoc.Div(cell.contents), { Code = function() has_code = true end })
        if not has_code and #text <= 24 and text:find("%w%-%w") and text:find("%d")
          and not text:find("%s") then
          cell.attr.classes:insert("whole")
          marked = true
        end
      end
    end
  end
  return marked
end

--- Size even-split tables by content, keep short hyphenated tokens whole, then stack
-- those that suit stacking on phones.
-- @param tbl pandoc.Table
-- @return pandoc.Table|nil
local function layout_table(tbl)
  local reset = drop_equal_widths(tbl)
  local whole = keep_tokens_whole(tbl)
  return stack_table(tbl) or ((reset or whole) and tbl or nil)
end

return { { Table = layout_table } }
