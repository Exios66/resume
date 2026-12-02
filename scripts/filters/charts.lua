-- Pandoc/Quarto filter: draws a chart from the table inside a `::: {.chart}` Div.
-- The table stays on the page after the chart as its accessible, printable source.
-- Design: .github/specs/2026-11-07-interactive-charts-design.md
-- Pure helpers live on the global CHARTS table so tests/lua/test_charts.lua can load
-- this file without Pandoc.

CHARTS = {}
local M = CHARTS

local MINUS = "\u{2212}"

--- Every number in a cell, in order. Handles a Unicode minus, a leading plus,
-- thousands commas and decimals; ignores %, ×, $, words and other text.
-- @param text string Cell text.
-- @return table List of numbers (empty when the cell holds none).
function M.parse_numbers(text)
  local s = (text or ""):gsub(MINUS, "-")
  local out, pos = {}, 1
  while true do
    local a, b, digits = s:find("(%d[%d,]*%.?%d*)", pos)
    if not a then break end
    -- A decimal point with no digit before it (".5", "−.5") belongs to the number.
    if a > 1 and s:sub(a - 1, a - 1) == "." and not (a > 2 and s:sub(a - 2, a - 2):match("%d")) then
      local frac = s:match("^%d+", a)
      local before = a > 2 and s:sub(a - 2, a - 2) or ""
      local before2 = a > 3 and s:sub(a - 3, a - 3) or ""
      local n = tonumber("0." .. frac)
      if before == "-" and not before2:match("[%w]") then n = -n end
      out[#out + 1] = n
      pos = a + #frac
      goto continue
    end
    -- A comma that is not followed by exactly three digits separates two numbers.
    local first = digits:match("^(%d+[%.%d]*)") or digits
    local clean = digits
    if not digits:match("^%d%d?%d?,%d%d%d") then
      clean, b = first, a + #first - 1
    else
      clean = digits:match("^[%d,]+%.?%d*"):gsub(",", "")
      b = a + #digits:match("^[%d,]+%.?%d*") - 1
    end
    clean = clean:gsub("%.$", "")
    local n = tonumber(clean)
    local before = a > 1 and s:sub(a - 1, a - 1) or ""
    local before2 = a > 2 and s:sub(a - 2, a - 2) or ""
    if before == "-" and not before2:match("[%w]") then n = -n end
    out[#out + 1] = n
    pos = b + 1
    ::continue::
  end
  return out
end

local function round(x, places)
  local m = 10 ^ (places or 10)
  return math.floor(x * m + 0.5) / m
end

--- Clean tick values (steps of 1, 2, 2.5 or 5 × 10^k) covering lo..hi.
-- @param lo number Smallest value to cover.
-- @param hi number Largest value to cover.
-- @param count integer Rough number of intervals wanted.
-- @return table Ascending tick values, both ends included.
function M.nice_ticks(lo, hi, count)
  if hi <= lo then hi = lo + 1 end
  local raw = (hi - lo) / (count or 5)
  local mag = 10 ^ math.floor(math.log(raw, 10))
  local step = mag * 10
  for _, f in ipairs({ 1, 2, 2.5, 5, 10 }) do
    if f * mag >= raw - 1e-12 then step = f * mag; break end
  end
  local start = math.floor(round(lo / step)) * step
  local stop = math.ceil(round(hi / step)) * step
  local ticks = {}
  for i = 0, math.floor(round((stop - start) / step)) do
    ticks[#ticks + 1] = round(start + i * step) + 0.0
  end
  return ticks
end

local function group_thousands(int)
  local s = int
  while true do
    local n
    s, n = s:gsub("^(%d+)(%d%d%d)", "%1,%2")
    if n == 0 then return s end
  end
end

--- Format a value for labels and tooltips.
-- @param n number Value.
-- @param unit string|nil Suffix such as "pts", "%" or "×".
-- @param signed boolean|nil Prefix positive values with "+".
-- @param decimals number|nil Fixed decimal places, so 0.560 keeps its zero; nil gives the shortest form.
-- @return string Text using a typographic minus for negatives.
function M.fmt(n, unit, signed, decimals)
  local body = decimals and string.format("%." .. decimals .. "f", math.abs(n)) or string.format("%.10g", math.abs(n))
  local int, frac = body:match("^(%d+)(%.?%d*)$")
  if int then body = group_thousands(int) .. frac end
  -- A value that rounds to zero at the chosen places carries no sign.
  if decimals and tonumber((body:gsub(",", ""))) == 0 then n = 0 end
  local sign = ""
  if n < 0 then sign = MINUS elseif signed and n > 0 then sign = "+" end
  unit = unit or ""
  -- Word units ("pts", "M") get a space; symbols ("%", "×") stay attached. Pandoc
  -- cannot parse a fenced-div attribute that starts with a space, so pages write "pts".
  if unit:match("^%a") then unit = " " .. unit end
  return sign .. body .. unit
end

--- A plotted value as the chart shows it: the chart's unit, and its `decimals` attribute when it
-- has one, so labels, mark names, tooltips and the summary match the source table. Axis ticks use
-- M.fmt directly and keep the shortest form.
local function vfmt(spec, n, signed)
  return M.fmt(n, spec.unit, signed, spec.decimals and tonumber(spec.decimals))
end

-- ------------------------------------------------------------------ drawing

-- Light-theme paint written onto every shape, so a chart still reads if styles.css
-- fails to load. The stylesheet's classes override these for both themes.
local PAINT = { c1 = "#008b9a", c2 = "#4f5fc4", c3 = "#c25e14", c1s = "#6cb2bb", grid = "#e2e8eb", muted = "#5b6970", paper = "#ffffff" }

local W = 640          -- viewBox width
local GUTTER = 190     -- left column for row labels
local RIGHT = 56       -- room for value labels after the plot
local BAND = 40        -- row height (also the hit-area height)
local BAR = 20         -- bar thickness (dataviz cap is 24)
local SLOT = 28        -- row height of a bar inside a series group (8px between the group's bars)
local GROUP_GAP = 14   -- extra space above each series group after the first
local R = 5            -- dot radius (8px minimum diameter)
local LABEL_ROOM = 64  -- plot inset that keeps a value label left of the data clear of row labels
local RING = 5         -- a full-width row band reaches this far past each side of the drawing, so its
                       -- focus ring clears a row label set flush against the edge (styles.css gives
                       -- .chart-body the room to show it)

-- A chart is drawn twice: the wide layout above, and a 256-unit layout for phones
-- in which each row label sits on its own line above its marks, so the whole plot
-- fits a phone without sideways scrolling. NARROW.stack is that label line's height.
local NARROW_W = 256
local NARROW = { stack = 0 }

--- Room a value label needs beside a mark, from the longest formatted value.
local function label_room(list, spec, signed)
  local longest = 0
  for _, v in ipairs(list) do longest = math.max(longest, utf8.len(vfmt(spec, v, signed))) end
  return longest * 7.5 + 14
end

--- Keep the plot interval increasing when value labels claim too much width.
local function scale_ends(width, left, right)
  if right > left then return left, right end
  local margin = math.max(14, math.floor(width * 0.15))
  return margin, width - margin
end

local function esc(s)
  return (tostring(s):gsub("&", "&amp;"):gsub("<", "&lt;"):gsub(">", "&gt;"):gsub('"', "&quot;"))
end

-- Coordinates keep one decimal; the phone drawing (NARROW, above) is shown at about
-- one pixel per unit, so it rounds to whole units.
local function num(x)
  if NARROW.stack > 0 then return string.format("%d", math.floor(x + 0.5)) end
  return (string.format("%.1f", x):gsub("%.0$", ""))
end

--- Split a label into at most two lines of max_chars, at spaces.
-- @param text string Label.
-- @param max_chars integer Characters per line.
-- @return table One or two lines; the second ends in "…" if text was cut.
function M.wrap_label(text, max_chars)
  if utf8.len(text) <= max_chars then return { text } end
  local first, rest = "", text
  for word in text:gmatch("%S+") do
    local candidate = first == "" and word or (first .. " " .. word)
    if utf8.len(candidate) > max_chars then break end
    first = candidate
  end
  if first == "" then first = text:sub(1, utf8.offset(text, max_chars) - 1) end
  rest = text:sub(#first + 1):gsub("^%s+", "")
  if utf8.len(rest) > max_chars then
    rest = rest:sub(1, utf8.offset(rest, max_chars) - 1):gsub("%s+$", "") .. "…"
  end
  return { first, rest }
end

local function fail(spec, message)
  error("chart: " .. (spec.file or "page") .. ": " .. message, 0)
end

local function column(spec, rows, name)
  if rows[1][name] == nil then fail(spec, "column '" .. tostring(name) .. "' not found") end
end

local function values(spec, rows, name, mode)
  local out = {}
  for i, row in ipairs(rows) do
    local found = M.parse_numbers(row[name])
    if #found == 0 then fail(spec, "no number in column '" .. name .. "', row " .. i) end
    out[i] = mode == "all" and found or found[1]
  end
  return out
end

local function linear(lo, hi, x0, x1)
  return function(v) return x0 + (v - lo) / (hi - lo) * (x1 - x0) end
end

local function text(class, x, y, anchor, body, extra)
  return string.format('<text class="%s" x="%s" y="%s" text-anchor="%s"%s>%s</text>',
    class, num(x), num(y), anchor, extra or "", esc(body))
end

local function line(class, x1, y1, x2, y2, stroke)
  return string.format('<line class="%s" x1="%s" y1="%s" x2="%s" y2="%s" fill="none" stroke="%s"/>',
    class, num(x1), num(y1), num(x2), num(y2), stroke)
end

-- The soft series (a dumbbell's "from" value) is a hollow ring, so before and after
-- differ by shape as well as shade, including in forced colours and greyscale print.
local function dot(color, cx, cy)
  local fill, stroke = PAINT[color], PAINT.paper
  if color == "c1s" then fill, stroke = PAINT.paper, PAINT.c1 end
  return string.format('<circle class="dot %s" cx="%s" cy="%s" r="%d" fill="%s" stroke="%s" stroke-width="2"/>',
    color, num(cx), num(cy), R, fill, stroke)
end

local function hit(x, y, w, h)
  return string.format('<rect class="hit" x="%s" y="%s" width="%s" height="%s" fill="transparent" stroke="none"/>',
    num(x), num(y), num(w), num(h))
end

-- One datum: focusable, named for screen readers, and carrying its tooltip text.
local function mark(tip_value, tip_label, body, row_index)
  return string.format('<g class="mark" tabindex="0" role="img" aria-label="%s" data-tip-value="%s" data-tip-label="%s" data-source-row="%d">%s</g>',
    esc(tip_label .. ": " .. tip_value), esc(tip_value), esc(tip_label), row_index, body)
end

--- Return SVG text for a row label, right-aligned in the gutter and centered on cy.
-- Labels wrap to at most two lines. The gutter defaults to GUTTER when omitted;
-- cy and gutter are in SVG viewBox units.
--- The hit band of a whole row, widened by RING on each side.
local function row_hit(y, width, h)
  return hit(-RING, y, width + 2 * RING, h)
end

local function row_label(label, cy, gutter, y)
  if NARROW.stack > 0 then
    -- Phone layout: one line above the marks, starting at the left edge.
    return text("cat", 0, y + 13, "start", M.wrap_label(label, 36)[1] .. (utf8.len(label) > 36 and "…" or ""))
  end
  gutter = gutter or GUTTER
  local lines = M.wrap_label(label, 26)
  if #lines == 1 then return text("cat", gutter - 12, cy + 4.5, "end", lines[1]) end
  return text("cat", gutter - 12, cy - 3, "end", lines[1]) .. text("cat", gutter - 12, cy + 12, "end", lines[2])
end

-- Vertical gridlines and tick labels for a horizontal value axis.
local function x_axis(ticks, sx, top, bottom, unit)
  local out = {}
  -- The phone layout labels every other gridline when there are more than four,
  -- keeping zero labelled when the axis has one.
  local every, anchor = (NARROW.stack > 0 and #ticks > 4) and 2 or 1, 1
  for i, t in ipairs(ticks) do if t == 0 then anchor = i end end
  for i, t in ipairs(ticks) do
    out[#out + 1] = line("grid", sx(t), top, sx(t), bottom, PAINT.grid)
    if (i - anchor) % every == 0 then
      out[#out + 1] = text("tick", sx(t), bottom + 18, "middle", M.fmt(t, unit))
    end
  end
  return table.concat(out)
end

-- Horizontal bar path from the baseline to the value: square at the baseline,
-- 4px rounded corners at the data end, for either direction.
local function bar_path(color, base, value_x, y)
  local r = math.min(4, math.abs(value_x - base))
  local d = value_x >= base and 1 or -1
  local e = value_x - d * r
  return string.format('<path class="bar %s" d="M%s %s H%s Q%s %s %s %s V%s Q%s %s %s %s H%s Z" fill="%s" stroke="none"/>',
    color, num(base), num(y), num(e), num(value_x), num(y), num(value_x), num(y + r),
    num(y + BAR - r), num(value_x), num(y + BAR), num(e), num(y + BAR), num(base), PAINT[color])
end

local function series_colors(spec, rows)
  local colors, order = {}, {}
  if not spec.series then return function() return "c1" end, order end
  column(spec, rows, spec.series)
  for _, row in ipairs(rows) do
    local s = row[spec.series]
    if not colors[s] then
      order[#order + 1] = s
      if #order > 3 then fail(spec, "at most three series") end
      colors[s] = ({ "c1", "c2", "c3" })[#order]
    end
  end
  return function(row) return colors[row[spec.series]] end, order
end

local function domain(spec, list, include_zero)
  local lo, hi = math.huge, -math.huge
  for _, v in ipairs(list) do lo, hi = math.min(lo, v), math.max(hi, v) end
  if include_zero then lo, hi = math.min(lo, 0), math.max(hi, 0) end
  if spec.ref then hi = math.max(hi, tonumber(spec.ref)) end
  lo = tonumber(spec.min) or lo
  hi = tonumber(spec.max) or hi
  local ticks = M.nice_ticks(lo, hi, 5)
  if spec.min then ticks[1] = lo end
  if spec.max then
    while #ticks > 1 and ticks[#ticks] > hi + 1e-9 do ticks[#ticks] = nil end
    if ticks[#ticks] < hi - 1e-9 then ticks[#ticks + 1] = hi end
  end
  return ticks[1], ticks[#ticks], ticks
end

local DRAW = {}

-- Draw a vertical reference line (spec.ref) with its label above the plot, in segments
-- that leave a gap at any row whose value label it would cross (the label's halo is too
-- thin to hide a line). spans[i] is the {left, right} extent of row i's value label. In the
-- phone layout each row's name sits on its own line from the left edge, so the line also
-- breaks wherever it would run through that name (labels[i]). The label ends at the line; when
-- that would run it past the left edge of a drawing `width` units wide, it moves right as far as
-- it must and no further, so a long label next to a line near the left edge is never clipped.
local function ref_line(out, spec, sx, top, bottom, band, stack, spans, labels, width, geo)
  local rx = sx(tonumber(spec.ref))
  local gaps = {}
  for i, span in ipairs(spans) do
    -- geo[i] (bars) gives each row's top, label line and bar slot; other kinds use even rows.
    local g = geo and geo[i] or { y = top + (i - 1) * band, stack = stack, slot = BAND }
    local y = g.y
    if g.stack > 0 and labels then
      local shown = math.min(utf8.len(labels[i]), 37)
      if rx <= shown * 7.5 + 3 then gaps[#gaps + 1] = { y + 1, y + 18 } end
    end
    if rx >= span[1] - 3 and rx <= span[2] + 3 then gaps[#gaps + 1] = { y + g.stack + 4, y + g.stack + g.slot - 4 } end
  end
  local y0 = top - 6
  for _, gap in ipairs(gaps) do
    if gap[1] > y0 then out[#out + 1] = line("ref", rx, y0, rx, gap[1], PAINT.muted) end
    y0 = math.max(y0, gap[2])
  end
  out[#out + 1] = line("ref", rx, y0, rx, bottom, PAINT.muted)
  local label = spec["ref-label"] or vfmt(spec, tonumber(spec.ref))
  local room = utf8.len(label) * 7
  if rx - room >= 0 then
    out[#out + 1] = text("ref-label", rx, top - 12, "end", label)
  else
    out[#out + 1] = text("ref-label", math.max(0, math.min(rx + 4, (width or W) - room)), top - 12, "start", label)
  end
end

--- Draw horizontal bars and their labels from the selected table columns.
-- @param spec table Chart attributes, including label and value column names;
--   optional series, min, max, ref, ref-label, unit and signed control the display.
-- @param rows table Rows mapping column names to cell text.
-- @return table, number, table, function SVG fragments, height in viewBox units,
--   legend names in series order, and an identity function for row indices.
-- Raises an error for missing columns or numeric values, more than two series,
-- or a positive minimum. Other errors from invalid attributes propagate.
function DRAW.bars(spec, rows)
  local stack = NARROW.stack
  local width = stack > 0 and NARROW_W or tonumber(spec["plot-width"]) or W
  local band = BAND + stack
  column(spec, rows, spec.label); column(spec, rows, spec.value)
  local vals = values(spec, rows, spec.value)
  local color_of, legend = series_colors(spec, rows)
  if tonumber(spec.min) and tonumber(spec.min) > 0 then
    fail(spec, "a bar chart must start at zero (min=\"" .. spec.min .. "\")")
  end
  local lo, hi, ticks = domain(spec, vals, true)
  local top = spec.ref and 26 or 10
  -- Consecutive rows that share a label are one category's series bars: the label is drawn
  -- once, the bars sit in SLOT-high rows, and GROUP_GAP separates the groups. A chart whose
  -- labels never repeat keeps one BAND-high row per bar.
  local grouped = false
  if spec.series then
    for i = 2, #rows do if rows[i][spec.label] == rows[i - 1][spec.label] then grouped = true end end
  end
  local geo, y = {}, top
  for i, row in ipairs(rows) do
    local first = not grouped or i == 1 or row[spec.label] ~= rows[i - 1][spec.label]
    if grouped and first and i > 1 then y = y + GROUP_GAP end
    geo[i] = { y = y, stack = first and stack or 0, slot = grouped and SLOT or BAND, first = first }
    y = y + geo[i].stack + geo[i].slot
  end
  local bottom = y
  -- Short category names should not spend 190px on an empty label gutter.
  -- Keep the wider default for long labels; give short ones room without pushing
  -- the zero line and every positive bar off the initial phone viewport.
  local longest = 0
  for _, row in ipairs(rows) do longest = math.max(longest, utf8.len(row[spec.label])) end
  local gutter = math.min(GUTTER, math.max(100, longest * 9 + 32))
  local signed = spec.signed == "true"
  local sx = linear(lo, hi, gutter + (lo < 0 and LABEL_ROOM or 0), width - RIGHT)
  if stack > 0 then
    local room = label_room(vals, spec, signed)
    gutter = 14
    local left, right = scale_ends(width, lo < 0 and room or gutter, width - room)
    sx = linear(lo, hi, left, right)
  end
  local out = { x_axis(ticks, sx, top, bottom, spec.unit) }
  if lo < 0 then out[#out + 1] = line("zero", sx(0), top, sx(0), bottom, PAINT.muted) end
  if spec.ref then
    local spans = {}
    for i, v in ipairs(vals) do
      local width = utf8.len(vfmt(spec, v, signed)) * 7.5
      local vx = sx(v)
      spans[i] = { v >= 0 and vx + 6 or vx - 6 - width, v >= 0 and vx + 6 + width or vx - 6 }
    end
    local names = {}
    for i, row in ipairs(rows) do names[i] = row[spec.label] end
    ref_line(out, spec, sx, top, bottom, band, stack, spans, names, width, geo)
  end
  for i, row in ipairs(rows) do
    local g = geo[i]
    local y, slot = g.y, g.slot
    local by = y + g.stack
    local v, color = vals[i], color_of(row)
    local label = row[spec.label] .. (spec.series and (" · " .. row[spec.series]) or "")
    local value_text = vfmt(spec, v, signed)
    local vx = sx(v)
    local tip = v >= 0 and text("val", vx + 6, by + slot / 2 + 4.5, "start", value_text)
      or text("val", vx - 6, by + slot / 2 + 4.5, "end", value_text)
    -- A group's label sits beside its first bar on wide charts and on its own line on phones.
    local name = g.first and row_label(row[spec.label], by + slot / 2, gutter, y) or ""
    out[#out + 1] = mark(value_text, label, row_hit(y, width, g.stack + slot) .. name
      .. bar_path(color, sx(math.max(lo, 0)), vx, by + (slot - BAR) / 2) .. tip, i)
  end
  return out, bottom + 28, legend, function(i) return i end
end

function DRAW.dumbbell(spec, rows)
  column(spec, rows, spec.label); column(spec, rows, spec.from); column(spec, rows, spec.to)
  local a, b = values(spec, rows, spec.from), values(spec, rows, spec.to)
  local all = {}
  for i = 1, #rows do all[#all + 1] = a[i]; all[#all + 1] = b[i] end
  local lo, hi, ticks = domain(spec, all, false)
  local stack, width = NARROW.stack, NARROW.stack > 0 and NARROW_W or W
  local band = BAND + stack
  local top = spec.ref and 26 or 10
  local bottom = top + #rows * band
  local sx = linear(lo, hi, GUTTER + LABEL_ROOM, W - RIGHT)
  if stack > 0 then
    local room = label_room(b, spec)
    local left, right = scale_ends(width, room, width - room)
    sx = linear(lo, hi, left, right)
  end
  local out = { x_axis(ticks, sx, top, bottom, spec.unit) }
  if spec.ref then
    local spans = {}
    for i = 1, #rows do
      local fx, tx, w = sx(a[i]), sx(b[i]), utf8.len(vfmt(spec, b[i])) * 7.5
      spans[i] = tx >= fx and { tx + 10, tx + 10 + w } or { tx - 10 - w, tx - 10 }
    end
    local names = {}
    for i, row in ipairs(rows) do names[i] = row[spec.label] end
    ref_line(out, spec, sx, top, bottom, band, stack, spans, names, width)
  end
  for i, row in ipairs(rows) do
    local y = top + (i - 1) * band
    local cy = y + stack + BAND / 2
    local fx, tx = sx(a[i]), sx(b[i])
    out[#out + 1] = mark(vfmt(spec, a[i]) .. " → " .. vfmt(spec, b[i]), row[spec.label],
      row_hit(y, width, band) .. row_label(row[spec.label], cy, nil, y)
      .. line("link", fx, cy, tx, cy, PAINT.muted) .. dot("c1s", fx, cy) .. dot("c1", tx, cy)
      .. (tx >= fx and text("val", tx + 10, cy + 4.5, "start", vfmt(spec, b[i]))
        or text("val", tx - 10, cy + 4.5, "end", vfmt(spec, b[i]))), i)
  end
  return out, bottom + 28, { spec["from-name"] or spec.from, spec["to-name"] or spec.to }, nil
end

function DRAW.step(spec, rows)
  column(spec, rows, spec.label); column(spec, rows, spec.value)
  local xs, ys = values(spec, rows, spec.label), values(spec, rows, spec.value)
  local lo, hi, ticks = domain(spec, ys, false)
  local narrow = NARROW.stack > 0
  -- The phone layout drops the plot a line so the last value label clears the axis note.
  local left, top, bottom = narrow and 44 or 56, narrow and 48 or 30, narrow and 248 or 230
  local W = narrow and NARROW_W or W
  local RIGHT = narrow and 34 or RIGHT
  local l2 = function(v) return math.log(v, 2) end
  local sx = linear(l2(xs[1]), l2(xs[#xs]), left + (narrow and 14 or 24), W - RIGHT)
  local sy = linear(lo, hi, bottom, top)
  local out = { text("axis-note", narrow and 0 or left - 44, 14, "start",
    (spec["axis-label"] or spec.value) .. " (axis starts at " .. M.fmt(lo, spec.unit) .. ")") }
  for _, t in ipairs(ticks) do
    out[#out + 1] = line("grid", left, sy(t), W - RIGHT + 16, sy(t), PAINT.grid)
    out[#out + 1] = text("tick", left - 8, sy(t) + 4.5, "end", M.fmt(t, spec.unit))
  end
  local d = {}
  for i = 1, #xs do
    d[#d + 1] = (i == 1 and "M" or ("H" .. num(sx(l2(xs[i]))) .. " V")) .. (i == 1 and (num(sx(l2(xs[i]))) .. " ") or "") .. num(sy(ys[i]))
  end
  out[#out + 1] = string.format('<path class="line c1" d="%s" fill="none" stroke="%s" stroke-width="2"/>',
    table.concat(d, " "), PAINT.c1)
  local px = {}
  for i = 1, #xs do px[i] = sx(l2(xs[i])) end
  for i, row in ipairs(rows) do
    local x = px[i]
    local short = xs[i] >= 1024 and (M.fmt(xs[i] / 1024) .. "K") or M.fmt(xs[i])
    -- Each hit column runs to the midpoints with its neighbours, so the readout
    -- always snaps to the nearest window and the columns never overlap.
    local x0 = i > 1 and (px[i - 1] + x) / 2 or x - (px[2] - x) / 2
    local x1 = i < #px and (x + px[i + 1]) / 2 or x + (x - px[i - 1]) / 2
    local body = hit(x0, top, x1 - x0, bottom - top)
      .. dot("c1", x, sy(ys[i])) .. text("tick", x, bottom + 18, "middle", short)
    if i == #rows then body = body .. text("val", x, sy(ys[i]) - 12, "middle", vfmt(spec, ys[i])) end
    out[#out + 1] = mark(vfmt(spec, ys[i]), row[spec.label] .. " tokens", body, i)
  end
  return out, bottom + 30, {}, nil
end

function DRAW.strip(spec, rows)
  column(spec, rows, spec.label); column(spec, rows, spec.from); column(spec, rows, spec.to)
  local a = values(spec, rows, spec.from, spec["from-mode"])
  local b = values(spec, rows, spec.to, spec["to-mode"])
  local stack = NARROW.stack
  local out, PANEL = {}, 72 + stack
  local from_name, to_name = spec["from-name"] or spec.from, spec["to-name"] or spec.to
  for i, row in ipairs(rows) do
    local y = 8 + (i - 1) * PANEL
    local cy = y + stack + 18
    local list, from_count = {}, 0
    for _, v in ipairs(type(a[i]) == "table" and a[i] or { a[i] }) do list[#list + 1] = v; from_count = from_count + 1 end
    for _, v in ipairs(type(b[i]) == "table" and b[i] or { b[i] }) do list[#list + 1] = v end
    local maxv = 0
    for _, v in ipairs(list) do maxv = math.max(maxv, v) end
    local ticks = M.nice_ticks(0, maxv, 4)
    local sx = linear(0, ticks[#ticks], GUTTER, W - RIGHT)
    if stack > 0 then sx = linear(0, ticks[#ticks], 14, NARROW_W - 24) end
    local panel = { row_label(row[spec.label], cy, nil, y), x_axis(ticks, sx, cy - 16, cy + 16, nil) }
    -- Hit areas are 24px wide but stop at the midpoint with the nearest other
    -- point, so close values never steal each other's tooltip.
    local xs = {}
    for j, v in ipairs(list) do xs[j] = sx(v) end
    for j, v in ipairs(list) do
      local color, who = j <= from_count and "c2" or "c1", j <= from_count and from_name or to_name
      local x0, x1 = xs[j] - 12, xs[j] + 12
      for k, other in ipairs(xs) do
        if k ~= j and other < xs[j] then x0 = math.max(x0, (other + xs[j]) / 2) end
        if k ~= j and other > xs[j] then x1 = math.min(x1, (other + xs[j]) / 2) end
      end
      panel[#panel + 1] = mark(vfmt(spec, v), row[spec.label] .. " · " .. who,
        hit(x0, cy - 12, x1 - x0, 24) .. dot(color, xs[j], cy), i)
    end
    out[#out + 1] = '<g class="panel">' .. table.concat(panel) .. "</g>"
  end
  return out, 8 + #rows * PANEL, { to_name, from_name }, nil
end

--- Draw signed estimates and intervals from the same source-table row.
-- Bounds must contain the estimate; the axis must contain every bound and zero.
function DRAW.interval(spec, rows)
  column(spec, rows, spec.label); column(spec, rows, spec.value)
  column(spec, rows, spec.lower); column(spec, rows, spec.upper)
  local means, lows, highs = values(spec, rows, spec.value), values(spec, rows, spec.lower), values(spec, rows, spec.upper)
  local lo, hi = 0, 0
  for i = 1, #rows do
    if lows[i] > means[i] or means[i] > highs[i] then fail(spec, "interval bounds must contain the estimate") end
    lo, hi = math.min(lo, lows[i]), math.max(hi, highs[i])
  end
  local requested_lo, requested_hi = tonumber(spec.min) or lo, tonumber(spec.max) or hi
  if requested_lo > lo or requested_hi < hi then fail(spec, "interval axis must include zero and all bounds") end
  if spec.max and requested_hi == requested_lo then fail(spec, "interval axis needs a positive span") end
  local ticks = M.nice_ticks(requested_lo, requested_hi, 4)
  -- Nice ticks may expand inferred ends, but authored bounds define the axis.
  if spec.min then ticks[1] = requested_lo end
  if spec.max then
    while #ticks > 1 and ticks[#ticks] > requested_hi + 1e-9 do ticks[#ticks] = nil end
    if ticks[#ticks] < requested_hi - 1e-9 then ticks[#ticks + 1] = requested_hi end
  end
  lo, hi = ticks[1], ticks[#ticks]
  local top, band, width = 70, 120, 320
  local bottom = top + (#rows - 1) * band + 80
  local sx = linear(lo, hi, 44, width - 24)
  local out = { x_axis(ticks, sx, top, bottom, spec.unit),
    line("ref", sx(0), top - 8, sx(0), bottom, PAINT.muted),
    text("ref-label", sx(0), top - 12, "middle", "no change") }
  for i, row in ipairs(rows) do
    local cy = top + (i - 1) * band + 32
    local lx, mx, hx = sx(lows[i]), sx(means[i]), sx(highs[i])
    local labels = M.wrap_label(row[spec.label], 26)
    local category = text("cat", 0, top + (i - 1) * band - 48, "start", labels[1])
    if labels[2] then category = category .. text("cat", 0, top + (i - 1) * band - 32, "start", labels[2]) end
    -- Confidence level belongs in the accessible name; tip numbers follow
    -- the source cells in column order without an extra numeric confidence label.
    local tip = vfmt(spec, means[i], true) .. "; " .. vfmt(spec, lows[i], true) .. " to " .. vfmt(spec, highs[i], true)
    out[#out + 1] = mark(tip, row[spec.label] .. " (mean and " .. (spec["interval-label"] or "interval") .. ")",
      row_hit(top + (i - 1) * band, width, i == #rows and 80 or band) .. category
      .. line("interval-range c1", lx, cy, hx, cy, PAINT.c1)
      .. line("interval-cap c1", lx, cy - 7, lx, cy + 7, PAINT.c1)
      .. line("interval-cap c1", hx, cy - 7, hx, cy + 7, PAINT.c1)
      .. dot("c1", mx, cy)
      .. text("val", lx, cy - 14, "middle", vfmt(spec, lows[i], true))
      .. text("val", hx, cy - 14, "middle", vfmt(spec, highs[i], true))
      .. text("val", mx, cy + 24, "middle", vfmt(spec, means[i], true)), i)
  end
  return out, bottom + 34, {}, nil
end

local function split_list(s)
  local out = {}
  for part in (s or ""):gmatch("[^|]+") do out[#out + 1] = (part:gsub("^%s+", ""):gsub("%s+$", "")) end
  return out
end

--- Draw a matrix of counts: one row per table row (spec.label), one column per name in
-- spec.columns ("A|B|…"), optionally with shorter phone headers in spec.short. Each cell prints
-- its count and its share of the row. Fill deepens with that share in one hue, capped at half
-- strength so ink text keeps its contrast in both themes; cells whose row and column share a
-- name (the diagonal of a confusion matrix) are outlined, so they never depend on colour.
-- Empty cells print 0 and are not focus stops. Raises an error for a missing or non-numeric
-- column, fewer than two columns, or a short list of the wrong length.
function DRAW.heatmap(spec, rows)
  column(spec, rows, spec.label)
  local cols, short = split_list(spec.columns), split_list(spec.short)
  if #cols < 2 then fail(spec, 'heatmap needs columns="A|B|…" naming at least two count columns') end
  if #short > 0 and #short ~= #cols then fail(spec, "short must name every column") end
  local counts = {}
  for c, name in ipairs(cols) do column(spec, rows, name); counts[c] = values(spec, rows, name) end
  local narrow = NARROW.stack > 0
  local width = narrow and NARROW_W or W
  local gutter = narrow and 0 or 150
  local cw = (width - gutter - (narrow and 0 or 8)) / #cols
  local ch = narrow and 40 or 52
  local head = narrow and 58 or 62
  local out = { text("axis-note", gutter + (width - gutter) / 2, 14, "middle", spec["column-title"] or "Predicted") }
  if not narrow then out[#out + 1] = text("axis-note", gutter - 12, head - 10, "end", spec["row-title"] or spec.label) end
  for c, name in ipairs(cols) do
    local lines = M.wrap_label((narrow and short[c]) or name, narrow and 9 or 14)
    for k, l in ipairs(lines) do
      out[#out + 1] = text("tick", gutter + (c - 0.5) * cw, head - 10 - (#lines - k) * 14, "middle", l)
    end
  end
  local y = head
  for r, row in ipairs(rows) do
    local name, total = row[spec.label], 0
    for c = 1, #cols do total = total + counts[c][r] end
    out[#out + 1] = row_label(name, y + NARROW.stack + ch / 2, gutter, y)
    local cy = y + NARROW.stack + ch / 2
    for c = 1, #cols do
      local n, x = counts[c][r], gutter + (c - 1) * cw
      local share = total > 0 and n / total or 0
      local diag = name == cols[c]
      local cell = string.format('<rect class="cell%s" x="%s" y="%s" width="%s" height="%s" rx="3" fill="%s" fill-opacity="%s"%s/>',
        diag and " diag" or "", num(x + 1), num(y + NARROW.stack + 1), num(cw - 2), num(ch - 2), PAINT.c1,
        n == 0 and "0" or string.format("%.2f", 0.06 + 0.44 * share),
        diag and (' stroke="' .. PAINT.c1 .. '" stroke-width="2"') or ' stroke="none"')
      local count = M.fmt(n)
      if n == 0 then
        out[#out + 1] = cell .. text("cell-n zero", x + cw / 2, cy + 5, "middle", count)
      else
        local pct = string.format("%.0f%%", share * 100)
        out[#out + 1] = mark(count, name .. " → " .. cols[c] .. ", " .. pct .. " of the row",
          hit(x + 1, y + NARROW.stack + 1, cw - 2, ch - 2) .. cell
          .. text("cell-n", x + cw / 2, cy - (narrow and 1 or 3), "middle", count)
          .. text("cell-p", x + cw / 2, cy + (narrow and 13 or 15), "middle", pct), r)
      end
    end
    y = y + NARROW.stack + ch
  end
  return out, y + 8, {}, nil
end

--- The series of a line chart, in column order. Solid series take c1, c2 and c3 in turn (at most
-- three); a column named in spec.dashed ("A|B") is drawn dashed in the colour of the series before
-- it, so a bound sits in the colour of the estimate it bounds.
local function line_series(spec)
  local dashed, out, solid = {}, {}, 0
  for _, d in ipairs(split_list(spec.dashed)) do dashed[d] = true end
  for _, name in ipairs(split_list(spec.columns)) do
    if dashed[name] and #out > 0 then
      local base = out[#out].color
      out[#out + 1] = { name = name, color = base, cls = base .. " dashed", point = base == "c1" and "c1s" or base }
    else
      solid = solid + 1
      if solid > 3 then fail(spec, "at most three solid series") end
      local c = ({ "c1", "c2", "c3" })[solid]
      out[#out + 1] = { name = name, color = c, cls = c, point = c }
    end
  end
  return out
end

--- Draw one line per series over an ordered numeric x (the spec.label column), on one value axis
-- (spec.min/max, unit, decimals). spec.ref marks an x value with a rule and label. Focus stops
-- sit every spec["marks-every"] rows, at the ref row and at the last row; each owns the x span to
-- the midpoints with its neighbours and reads out every series at its x. Raises an error for
-- missing columns, x values that do not increase, or more than three solid series.
function DRAW.line(spec, rows)
  column(spec, rows, spec.label)
  local series = line_series(spec)
  if #series == 0 then fail(spec, 'line needs columns="A|B|…" naming its series') end
  local xs = values(spec, rows, spec.label)
  for i = 2, #xs do if xs[i] <= xs[i - 1] then fail(spec, "line x values must increase") end end
  local ys, lo, hi = {}, math.huge, -math.huge
  for s, ser in ipairs(series) do
    column(spec, rows, ser.name)
    ys[s] = values(spec, rows, ser.name)
    for _, v in ipairs(ys[s]) do lo, hi = math.min(lo, v), math.max(hi, v) end
  end
  lo, hi = tonumber(spec.min) or lo, tonumber(spec.max) or hi
  local ticks = M.nice_ticks(lo, hi, 5)
  if spec.min then ticks[1] = lo end
  if spec.max then
    while #ticks > 1 and ticks[#ticks] > hi + 1e-9 do ticks[#ticks] = nil end
    if ticks[#ticks] < hi - 1e-9 then ticks[#ticks + 1] = hi end
  end
  lo, hi = ticks[1], ticks[#ticks]
  local narrow = NARROW.stack > 0
  local width = narrow and NARROW_W or W
  local left, right, top, bottom = narrow and 30 or 48, width - (narrow and 10 or 24), 30, narrow and 200 or 260
  local sx = linear(xs[1], xs[#xs], left, right)
  local sy = linear(lo, hi, bottom, top)
  local out = {}
  if spec["y-title"] then out[#out + 1] = text("axis-note", 0, 14, "start", spec["y-title"]) end
  local every = (narrow and #ticks > 4) and 2 or 1
  for i, t in ipairs(ticks) do
    out[#out + 1] = line("grid", left, sy(t), right, sy(t), PAINT.grid)
    if (i - 1) % every == 0 then out[#out + 1] = text("tick", left - 8, sy(t) + 4.5, "end", M.fmt(t, spec.unit)) end
  end
  local places = tonumber(spec["x-decimals"]) or 2
  for _, t in ipairs(M.nice_ticks(xs[1], xs[#xs], narrow and 4 or 8)) do
    if t >= xs[1] - 1e-9 and t <= xs[#xs] + 1e-9 then
      out[#out + 1] = text("tick", sx(t), bottom + 18, "middle", string.format("%." .. places .. "f", t))
    end
  end
  if spec["x-title"] then out[#out + 1] = text("axis-note", (left + right) / 2, bottom + 38, "middle", spec["x-title"]) end
  local ref = tonumber(spec.ref)
  if ref then
    local rx = sx(ref)
    local label = spec["ref-label"] or string.format("%." .. places .. "f", ref)
    out[#out + 1] = line("ref", rx, top - 6, rx, bottom, PAINT.muted)
    if rx - utf8.len(label) * 7 >= 0 then
      out[#out + 1] = text("ref-label", rx, top - 12, "end", label)
    else
      out[#out + 1] = text("ref-label", math.min(rx + 4, width - utf8.len(label) * 7), top - 12, "start", label)
    end
  end
  for s, ser in ipairs(series) do
    local d = {}
    for i = 1, #xs do d[i] = (i == 1 and "M" or "L") .. num(sx(xs[i])) .. " " .. num(sy(ys[s][i])) end
    out[#out + 1] = string.format('<path class="line %s" d="%s" fill="none" stroke="%s" stroke-width="2"%s/>',
      ser.cls, table.concat(d, " "), PAINT[ser.color], ser.cls:find("dashed") and ' stroke-dasharray="5 4"' or "")
  end
  local stops, step = {}, tonumber(spec["marks-every"]) or 1
  for i = 1, #xs do
    if (i - 1) % step == 0 or i == #xs or (ref and math.abs(xs[i] - ref) < 1e-9) then stops[#stops + 1] = i end
  end
  for k, i in ipairs(stops) do
    local x = sx(xs[i])
    local x0 = k > 1 and (sx(xs[stops[k - 1]]) + x) / 2 or left - 6
    local x1 = k < #stops and (x + sx(xs[stops[k + 1]])) / 2 or right + 6
    local body, parts = hit(x0, top, x1 - x0, bottom - top) .. line("guide", x, top, x, bottom, PAINT.muted), {}
    for s, ser in ipairs(series) do
      body = body .. string.format('<circle class="pt %s" cx="%s" cy="%s" r="4" fill="%s" stroke="%s" stroke-width="2"/>',
        ser.point, num(x), num(sy(ys[s][i])), ser.point == "c1s" and PAINT.paper or PAINT[ser.color], ser.point == "c1s" and PAINT.c1 or PAINT.paper)
      parts[s] = ser.name .. " " .. vfmt(spec, ys[s][i])
    end
    out[#out + 1] = mark(table.concat(parts, ", "), rows[i][spec.label] .. " " .. (spec["x-name"] or spec.label:lower()), body, i)
  end
  local legend = {}
  for s, ser in ipairs(series) do legend[s] = ser.name end
  return out, bottom + (spec["x-title"] and 48 or 30), legend, nil
end

local function summary(spec, rows)
  if spec.summary then return spec.summary end
  if spec.kind == "line" then
    local series, picks = line_series(spec), { 1, #rows }
    local ref = tonumber(spec.ref)
    for i, row in ipairs(rows) do
      local x = M.parse_numbers(row[spec.label])[1]
      if ref and x and math.abs(x - ref) < 1e-9 then table.insert(picks, 2, i) end
    end
    local parts = {}
    for _, i in ipairs(picks) do
      local cells = {}
      for s, ser in ipairs(series) do cells[s] = ser.name .. " " .. rows[i][ser.name] end
      parts[#parts + 1] = "at " .. rows[i][spec.label] .. ", " .. table.concat(cells, ", ")
    end
    return (spec.title or "Chart") .. ": " .. #rows .. " points; " .. table.concat(parts, "; ") .. ". Full values in the table below."
  end
  if spec.kind == "heatmap" then
    local cols, parts = split_list(spec.columns), {}
    for _, row in ipairs(rows) do
      local cells = {}
      for c, name in ipairs(cols) do cells[c] = row[name] end
      parts[#parts + 1] = row[spec.label] .. " " .. table.concat(cells, ", ")
    end
    return (spec.title or "Chart") .. ": rows are " .. spec.label .. ", columns " .. table.concat(cols, ", ")
      .. ". " .. table.concat(parts, "; ") .. ". Full values in the table below."
  end
  if spec.kind == "interval" then
    local parts = {}
    for _, row in ipairs(rows) do
      parts[#parts + 1] = row[spec.label] .. " mean " .. row[spec.value] .. ", "
        .. (spec["interval-label"] or "interval") .. " " .. row[spec.lower] .. " to " .. row[spec.upper]
    end
    return (spec.title or "Chart") .. ": " .. table.concat(parts, "; ") .. ". Zero is no change. Full values in the table below."
  end
  local parts = {}
  for _, row in ipairs(rows) do
    local cells = {}
    -- Plotted values only, formatted as on the chart, honouring from-mode / to-mode.
    local cols = { { spec.value, "first" }, { spec.from, spec["from-mode"] }, { spec.to, spec["to-mode"] } }
    for k = 1, 3 do
      local key, mode = cols[k][1], cols[k][2]
      if key and row[key] then
        local nums, shown = M.parse_numbers(row[key]), {}
        for n, v in ipairs(nums) do
          if mode == "all" or n == 1 then shown[#shown + 1] = vfmt(spec, v) end
        end
        cells[#cells + 1] = table.concat(shown, ", ")
      end
    end
    parts[#parts + 1] = row[spec.label] .. " " .. table.concat(cells, " to ")
  end
  return (spec.title or "Chart") .. ": " .. table.concat(parts, "; ") .. ". Full values in the table below."
end

--- Render one chart as an HTML figure holding an inline SVG.
-- @param spec table Div attributes (kind, title, label, value, from, to, series, …).
-- @param rows table List of rows, each mapping header text to cell text.
-- @return string HTML for the figure.
function M.render(spec, rows)
  local draw = DRAW[spec.kind or ""]
  if not draw then fail(spec, "unknown kind '" .. tostring(spec.kind) .. "'") end
  if spec.kind == "interval" then
    if #rows == 0 then fail(spec, "needs at least one row") end
  elseif #rows < 2 then fail(spec, "needs at least two rows") end
  local width = spec.kind == "interval" and 320 or (tonumber(spec["plot-width"]) or W)
  local places = spec.decimals and tonumber(spec.decimals)
  if spec.decimals and not (places and places % 1 == 0 and places >= 0 and places <= 6) then
    fail(spec, "decimals must be a whole number from 0 to 6")
  end
  if spec["plot-width"] and (spec.kind ~= "bars" or not tonumber(spec["plot-width"]) or width < 320 or width > W or width % 1 ~= 0) then
    fail(spec, "plot-width requires bars and an integer width from 320 to 640")
  end
  local body, height, legend = draw(spec, rows)
  -- Charts wider than a phone get a second drawing in the phone layout.
  local narrow_svg = ""
  if width > NARROW_W and spec.kind ~= "interval" then
    NARROW.stack = 18
    local ok, narrow_body, narrow_height = pcall(draw, spec, rows)
    NARROW.stack = 0
    if not ok then error(narrow_body, 0) end
    -- It ships in a <template>; site.js swaps it in at phone widths, so only one
    -- drawing is ever in the document and the wide one remains without scripts.
    narrow_svg = string.format('<template class="chart-narrow"><svg class="chart-narrow" viewBox="0 0 %d %s" width="%d" height="%s" role="group" aria-label="%s">%s</svg>',
      NARROW_W, num(narrow_height), NARROW_W, num(narrow_height), esc(summary(spec, rows)), table.concat(narrow_body)) .. "</template>"
  end
  local keys = { "c1", "c2", "c3" }
  if spec.kind == "dumbbell" then keys = { "c1s", "c1" } end
  if spec.kind == "line" then
    keys = {}
    for s, ser in ipairs(line_series(spec)) do keys[s] = ser.cls end
  end
  local legend_html = ""
  if #legend >= 2 then
    local items = {}
    for i, name in ipairs(legend) do
      items[i] = string.format('<li><span class="key %s"></span>%s</li>', keys[i], esc(name))
    end
    legend_html = '<ul class="chart-legend">' .. table.concat(items) .. "</ul>"
  end
  local title_attr = spec.evidence_id and (' id="' .. esc(spec.evidence_id .. '-title') .. '" tabindex="-1"') or ""
  local tools = spec.source_id and ('<p class="chart-tools"><a href="#' .. esc(spec.source_id)
    .. '" aria-label="View exact values for ' .. esc(spec.title or "Chart") .. '">View exact values</a></p>') or ""
  return string.format('<figure class="chart chart-%s"><figcaption class="chart-title"%s>%s</figcaption>%s'
    .. '<div class="chart-body" tabindex="0" role="group" aria-label="%s">'
    .. '<svg viewBox="0 0 %d %s" width="%d" height="%s" role="group" aria-label="%s">%s</svg></div>%s%s</figure>',
    spec.kind, title_attr, esc(spec.title or ""), legend_html,
    esc((spec.title or "Chart") .. ", scrollable"),
    width, num(height), width, num(height), esc(summary(spec, rows)), table.concat(body), narrow_svg, tools)
end

-- ------------------------------------------------------------------- filter

local function has_class(el, name)
  for _, c in ipairs(el.classes or {}) do if c == name then return true end end
  return false
end

local function cells_text(row)
  local out = {}
  for i, c in ipairs(row.cells) do out[i] = pandoc.utils.stringify(c.contents) end
  return out
end

local chart_count = 0

--- Replace a `.chart` Div with the chart figure followed by its table.
function Div(el)
  if not has_class(el, "chart") then return nil end
  local spec = {}
  for k, v in pairs(el.attributes) do spec[k] = v end
  spec.file = quarto and quarto.doc and quarto.doc.input_file or nil
  local tbl, at
  for i, block in ipairs(el.content) do
    if block.t == "Table" or block.tag == "Table" then tbl, at = block, i; break end
  end
  if not tbl then fail(spec, "a .chart block needs a table") end
  local headers = cells_text(tbl.head.rows[1])
  local rows = {}
  for _, body in ipairs(tbl.bodies) do
    for _, r in ipairs(body.body) do
      local cells, row = cells_text(r), {}
      for j, h in ipairs(headers) do row[h] = cells[j] end
      rows[#rows + 1] = row
    end
  end
  chart_count = chart_count + 1
  spec.evidence_id = "chart-evidence-" .. chart_count
  spec.source_id = tbl.attr.identifier ~= "" and tbl.attr.identifier or (spec.evidence_id .. "-data")
  tbl.attr.identifier = spec.source_id
  tbl.attr.classes:insert("chart-source")
  tbl.attr.attributes["tabindex"] = "-1"
  tbl.attr.attributes["aria-labelledby"] = spec.evidence_id .. "-title"
  -- Keep every authored block; the figure goes directly before the charted table.
  local out = {}
  for i, block in ipairs(el.content) do
    if i == at then out[#out + 1] = pandoc.RawBlock("html", M.render(spec, rows)) end
    out[#out + 1] = block
    if i == at then
      out[#out + 1] = pandoc.RawBlock("html", '<p class="chart-return"><a href="#' .. esc(spec.evidence_id .. '-title')
        .. '" aria-label="Return to chart: ' .. esc(spec.title or "Chart") .. '">Return to chart</a></p>')
    end
  end
  return out
end
