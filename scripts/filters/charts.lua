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
local function vfmt(spec, n, signed, places)
  local decimals = spec.decimals and tonumber(spec.decimals) or (places and places > 0 and places or nil)
  return M.fmt(n, spec.unit, signed, decimals)
end

-- ------------------------------------------------------------------ drawing

-- Light-theme paint written onto every shape, so a chart still reads if styles.css
-- fails to load. The stylesheet's classes override these for both themes.
local PAINT = { c1 = "#008b9a", c2 = "#4f5fc4", c1s = "#6cb2bb", grid = "#e2e8eb", muted = "#5b6970", paper = "#ffffff" }

local W = 640          -- viewBox width
local GUTTER = 190     -- left column for row labels
local RIGHT = 56       -- room for value labels after the plot
local BAND = 40        -- row height (also the hit-area height)
local BAR = 20         -- bar thickness (dataviz cap is 24)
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
-- @param dp table|nil Decimal places per value, as the labels are drawn ("100.0%", not "100%").
local function label_room(list, spec, signed, dp)
  local longest = 0
  for i, v in ipairs(list) do longest = math.max(longest, utf8.len(vfmt(spec, v, signed, dp and dp[i]))) end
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

-- Quarto replaces error() with one that logs and carries on, which would publish the faulty chart.
-- A failed assert still stops the build.
local function fail(spec, message)
  assert(false, "chart: " .. (spec.file or "page") .. ": " .. message)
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

--- Decimal places written in each row's first number, so a label repeats its source
-- cell ("0.560", "2.0×") instead of dropping trailing zeros.
-- @return table Places per row (0 for whole numbers).
local function places(rows, name)
  local out = {}
  for i, row in ipairs(rows) do
    local first = (row[name] or ""):match("%d[%d,]*%.?%d*") or ""
    out[i] = #(first:match("%.(%d+)$") or "")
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
      if #order > 2 then fail(spec, "at most two series") end
      colors[s] = #order == 1 and "c1" or "c2"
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
    local step = #ticks > 1 and ticks[2] - ticks[1] or 0
    while #ticks > 1 and ticks[#ticks] > hi + 1e-9 do ticks[#ticks] = nil end
    if ticks[#ticks] < hi - 1e-9 then
      -- An authored end close to the last nice tick replaces it, so "1.5" and "1.6" never crowd.
      if #ticks > 1 and hi - ticks[#ticks] < step * 0.6 then ticks[#ticks] = nil end
      ticks[#ticks + 1] = hi
    end
  end
  return ticks[1], ticks[#ticks], ticks
end

local DRAW = {}

-- Draw a vertical reference line (spec.ref) with its label above the plot, in segments
-- that leave a gap at any row whose value label it would cross (the label's halo is too
-- thin to hide a line). spans[i] is the {left, right} extent of row i's value label. In the
-- phone layout each row's name sits on its own line from the left edge, so the line also
-- breaks wherever it would run through that name (labels[i]).
local function ref_line(out, spec, sx, top, bottom, band, stack, spans, labels)
  local rx = sx(tonumber(spec.ref))
  local gaps = {}
  for i, span in ipairs(spans) do
    local y = top + (i - 1) * band
    if stack > 0 and labels then
      local shown = math.min(utf8.len(labels[i]), 37)
      if rx <= shown * 7.5 + 3 then gaps[#gaps + 1] = { y + 1, y + 18 } end
    end
    if rx >= span[1] - 3 and rx <= span[2] + 3 then gaps[#gaps + 1] = { y + stack + 8, y + stack + BAND - 8 } end
  end
  local y0 = top - 6
  for _, gap in ipairs(gaps) do
    if gap[1] > y0 then out[#out + 1] = line("ref", rx, y0, rx, gap[1], PAINT.muted) end
    y0 = math.max(y0, gap[2])
  end
  out[#out + 1] = line("ref", rx, y0, rx, bottom, PAINT.muted)
  out[#out + 1] = text("ref-label", rx, top - 12, "end", spec["ref-label"] or vfmt(spec, tonumber(spec.ref)))
end

--- Draw horizontal bars and their labels from the selected table columns.
-- @param spec table Chart attributes, including label and value column names;
--   optional series, min, max, ref, ref-label, unit and signed control the display.
--   Optional lower and upper name interval columns; each row then gets an error-bar
--   whisker, and interval-label names the interval in each mark's accessible name.
-- @param rows table Rows mapping column names to cell text.
-- @return table, number, table, function SVG fragments, height in viewBox units,
--   legend names in series order, and an identity function for row indices.
-- Raises an error for missing columns or numeric values, more than two series,
-- a positive minimum, or an interval that does not contain its value. Other errors from
-- invalid attributes propagate.
function DRAW.bars(spec, rows)
  local stack = NARROW.stack
  local width = stack > 0 and NARROW_W or tonumber(spec["plot-width"]) or W
  local band = BAND + stack
  column(spec, rows, spec.label); column(spec, rows, spec.value)
  local vals = values(spec, rows, spec.value)
  local lows, highs
  if spec.lower or spec.upper then
    if not (spec.lower and spec.upper) then fail(spec, "error bars need both lower and upper columns") end
    column(spec, rows, spec.lower); column(spec, rows, spec.upper)
    lows, highs = values(spec, rows, spec.lower), values(spec, rows, spec.upper)
    for i = 1, #rows do
      if lows[i] > vals[i] or vals[i] > highs[i] then fail(spec, "error bar on row " .. i .. " must contain its value") end
    end
  end
  local color_of, legend = series_colors(spec, rows)
  if tonumber(spec.min) and tonumber(spec.min) > 0 then
    fail(spec, "a bar chart must start at zero (min=\"" .. spec.min .. "\")")
  end
  local extent = {}
  for i, v in ipairs(vals) do
    extent[#extent + 1] = v
    if lows then extent[#extent + 1] = lows[i]; extent[#extent + 1] = highs[i] end
  end
  local lo, hi, ticks = domain(spec, extent, true)
  if lows and (lo > math.min(table.unpack(extent)) + 1e-9 or hi < math.max(table.unpack(extent)) - 1e-9) then
    fail(spec, "the axis must include every error-bar bound")
  end
  -- A value label sits past the bar's end, or past its whisker when it has one.
  local function label_x(i, sx)
    local v = vals[i]
    if v >= 0 then return math.max(sx(v), lows and sx(highs[i]) or -math.huge) + 6 end
    return math.min(sx(v), lows and sx(lows[i]) or math.huge) - 6
  end
  local top = spec.ref and 26 or 10
  local bottom = top + #rows * band
  -- Short category names should not spend 190px on an empty label gutter.
  -- Keep the wider default for long labels; give short ones room without pushing
  -- the zero line and every positive bar off the initial phone viewport.
  local longest = 0
  for _, row in ipairs(rows) do longest = math.max(longest, utf8.len(row[spec.label])) end
  local gutter = math.min(GUTTER, math.max(100, longest * 9 + 32))
  local signed = spec.signed == "true"
  local dp = places(rows, spec.value)
  local dp_lo, dp_hi = lows and places(rows, spec.lower), lows and places(rows, spec.upper)
  local sx = linear(lo, hi, gutter + (lo < 0 and LABEL_ROOM or 0), width - RIGHT)
  if stack > 0 then
    local room = label_room(vals, spec, signed, dp)
    gutter = 14
    local left, right = scale_ends(width, lo < 0 and room or gutter, width - room)
    sx = linear(lo, hi, left, right)
  end
  local out = { x_axis(ticks, sx, top, bottom, spec.unit) }
  if lo < 0 then out[#out + 1] = line("zero", sx(0), top, sx(0), bottom, PAINT.muted) end
  if spec.ref then
    local spans = {}
    for i, v in ipairs(vals) do
      local width = utf8.len(vfmt(spec, v, signed, dp[i])) * 7.5
      local lx = label_x(i, sx)
      spans[i] = { v >= 0 and lx or lx - width, v >= 0 and lx + width or lx }
    end
    local names = {}
    for i, row in ipairs(rows) do names[i] = row[spec.label] end
    ref_line(out, spec, sx, top, bottom, band, stack, spans, names)
  end
  for i, row in ipairs(rows) do
    local y = top + (i - 1) * band
    local by = y + stack
    local v, color = vals[i], color_of(row)
    local label = row[spec.label] .. (spec.series and (" · " .. row[spec.series]) or "")
    local value_text = vfmt(spec, v, signed, dp[i])
    local vx = sx(v)
    local lx = label_x(i, sx)
    local tip = v >= 0 and text("val", lx, by + BAND / 2 + 4.5, "start", value_text)
      or text("val", lx, by + BAND / 2 + 4.5, "end", value_text)
    local whisker, tip_value = "", value_text
    if lows then
      local cy, x0, x1 = by + BAND / 2, sx(lows[i]), sx(highs[i])
      whisker = line("whisker", x0, cy, x1, cy, PAINT.muted)
        .. line("whisker", x0, cy - 6, x0, cy + 6, PAINT.muted) .. line("whisker", x1, cy - 6, x1, cy + 6, PAINT.muted)
      tip_value = value_text .. "; " .. (spec["interval-label"] or "interval") .. " "
        .. vfmt(spec, lows[i], signed, dp_lo[i]) .. " to " .. vfmt(spec, highs[i], signed, dp_hi[i])
    end
    out[#out + 1] = mark(tip_value, label, row_hit(y, width, band) .. row_label(row[spec.label], by + BAND / 2, gutter, y)
      .. bar_path(color, sx(math.max(lo, 0)), vx, by + (BAND - BAR) / 2) .. whisker .. tip, i)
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
    ref_line(out, spec, sx, top, bottom, band, stack, spans, names)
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
  local dp = places(rows, spec.value)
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
    local y_text = vfmt(spec, ys[i], false, dp[i])
    if i == #rows then body = body .. text("val", x, sy(ys[i]) - 12, "middle", y_text) end
    out[#out + 1] = mark(y_text, row[spec.label] .. " tokens", body, i)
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

-- The drawn width of a value label in viewBox units, close enough to keep labels apart.
local NARROW_GLYPH = { [" "] = 3.5, ["."] = 3.5, [","] = 3.5, ["%"] = 10, ["+"] = 8, ["−"] = 8 }
local function label_width(s)
  local w = 0
  for _, c in utf8.codes(s) do w = w + (NARROW_GLYPH[utf8.char(c)] or 7) end
  -- Phone labels are set larger for the size of the drawing.
  return NARROW.stack > 0 and w * 1.2 or w
end

--- Draw signed estimates and intervals from the same source-table row.
-- Each bound's number sits beside its cap and the estimate's above its dot; the dashed zero line breaks
-- wherever it would cross a number or, on phones, a row's name.
-- Bounds must contain the estimate; the axis must contain every bound and, unless signed="false", zero.
function DRAW.interval(spec, rows)
  column(spec, rows, spec.label); column(spec, rows, spec.value)
  column(spec, rows, spec.lower); column(spec, rows, spec.upper)
  local means, lows, highs = values(spec, rows, spec.value), values(spec, rows, spec.lower), values(spec, rows, spec.upper)
  local dp_mean, dp_low, dp_high = places(rows, spec.value), places(rows, spec.lower), places(rows, spec.upper)
  -- Changes are signed and drawn against a zero line. signed="false" plots plain values: no plus signs
  -- and no zero line, on an axis that starts wherever min says.
  local signed = spec.signed ~= "false"
  local lo, hi = signed and 0 or lows[1], signed and 0 or highs[1]
  for i = 1, #rows do
    if lows[i] > means[i] or means[i] > highs[i] then fail(spec, "interval bounds must contain the estimate") end
    lo, hi = math.min(lo, lows[i]), math.max(hi, highs[i])
  end
  local requested_lo, requested_hi = tonumber(spec.min) or lo, tonumber(spec.max) or hi
  if requested_lo > lo or requested_hi < hi then fail(spec, "interval axis must include " .. (signed and "zero and " or "") .. "all bounds") end
  if spec.max and requested_hi == requested_lo then fail(spec, "interval axis needs a positive span") end
  local ticks = M.nice_ticks(requested_lo, requested_hi, 4)
  -- Nice ticks may expand inferred ends, but authored bounds define the axis. An authored end close to
  -- its neighbouring nice tick replaces that tick, so the two labels cannot collide (zero keeps its line).
  local step = #ticks > 1 and ticks[2] - ticks[1] or 0
  if spec.min then
    ticks[1] = requested_lo
    if #ticks > 2 and ticks[2] - requested_lo < step * 0.6 then table.remove(ticks, 2) end
  end
  if spec.max then
    while #ticks > 1 and ticks[#ticks] > requested_hi + 1e-9 do ticks[#ticks] = nil end
    if ticks[#ticks] < requested_hi - 1e-9 then
      if #ticks > 1 and requested_hi - ticks[#ticks] < step * 0.6 then ticks[#ticks] = nil end
      ticks[#ticks + 1] = requested_hi
    end
  end
  lo, hi = ticks[1], ticks[#ticks]
  local stack, width, gutter = NARROW.stack, W, 0
  if stack > 0 then
    width = NARROW_W
  else
    local longest = 0
    for _, row in ipairs(rows) do longest = math.max(longest, utf8.len(row[spec.label])) end
    gutter = math.min(GUTTER, math.max(100, longest * 9 + 32))
  end
  local shown = {}
  for i = 1, #rows do
    shown[i] = { mean = vfmt(spec, means[i], signed, dp_mean[i]), low = vfmt(spec, lows[i], signed, dp_low[i]),
      high = vfmt(spec, highs[i], signed, dp_high[i]) }
  end
  -- Give the axis all the room the outer numbers leave: pull each end in until every bound's number fits.
  local x0, x1 = gutter + 26, width - 26
  for _ = 1, 12 do
    local sx = linear(lo, hi, x0, x1)
    for i = 1, #rows do
      x0 = math.max(x0, x0 + gutter + 6 - (sx(lows[i]) - 10 - label_width(shown[i].low)))
      x1 = math.min(x1, x1 - (sx(highs[i]) + 10 + label_width(shown[i].high) - width + 6))
    end
  end
  local sx = linear(lo, hi, scale_ends(width, x0, x1))
  local zx = sx(0)
  local top, band = signed and 34 or 14, stack + 60
  local bottom = top + #rows * band
  local out = { x_axis(ticks, sx, top, bottom, spec.unit), "" }
  local zero, from = {}, top - 6
  local function break_line(y0, y1)
    if y0 > from then zero[#zero + 1] = line("ref", zx, from, zx, y0, PAINT.muted) end
    from = math.max(from, y1)
  end
  for i, row in ipairs(rows) do
    local y = top + (i - 1) * band
    local cy = y + stack + 36
    local lx, mx, hx = sx(lows[i]), sx(means[i]), sx(highs[i])
    local text_of, half = shown[i], label_width(shown[i].mean) / 2
    local function crosses(left, right) return zx >= left - 3 and zx <= right + 3 end
    if stack > 0 and zx <= math.min(utf8.len(row[spec.label]), 37) * 7.5 + 3 then break_line(y + 1, y + 18) end
    if crosses(mx - half, mx + half) then break_line(cy - 26, cy - 10) end
    if crosses(lx - 10 - label_width(text_of.low), lx - 10) or crosses(hx + 10, hx + 10 + label_width(text_of.high)) then
      break_line(cy - 10, cy + 10)
    end
    -- Tip numbers follow the source cells in column order; the confidence level belongs in the name.
    out[#out + 1] = mark(text_of.mean .. "; " .. text_of.low .. " to " .. text_of.high,
      row[spec.label] .. " (mean and " .. (spec["interval-label"] or "interval") .. ")",
      row_hit(y, width, band) .. row_label(row[spec.label], cy, gutter, y)
      .. line("interval-range c1", lx, cy, hx, cy, PAINT.c1)
      .. line("interval-cap c1", lx, cy - 7, lx, cy + 7, PAINT.c1)
      .. line("interval-cap c1", hx, cy - 7, hx, cy + 7, PAINT.c1)
      .. dot("c1", mx, cy)
      .. text("val", lx - 10, cy + 4.5, "end", text_of.low) .. text("val", hx + 10, cy + 4.5, "start", text_of.high)
      .. text("val", mx, cy - 13, "middle", text_of.mean), i)
  end
  break_line(bottom, bottom)
  if signed then out[2] = table.concat(zero) .. text("ref-label", zx, top - 14, "middle", "no change") end
  return out, bottom + 28, {}, nil
end

local function summary(spec, rows)
  if spec.summary then return spec.summary end
  if spec.kind == "interval" then
    local parts = {}
    for _, row in ipairs(rows) do
      parts[#parts + 1] = row[spec.label] .. " mean " .. row[spec.value] .. ", "
        .. (spec["interval-label"] or "interval") .. " " .. row[spec.lower] .. " to " .. row[spec.upper]
    end
    return (spec.title or "Chart") .. ": " .. table.concat(parts, "; ")
      .. (spec.signed ~= "false" and ". Zero is no change" or "") .. ". Full values in the table below."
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
  local width = tonumber(spec["plot-width"]) or W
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
  if width > NARROW_W then
    NARROW.stack = 18
    local ok, narrow_body, narrow_height = pcall(draw, spec, rows)
    NARROW.stack = 0
    assert(ok, narrow_body)
    -- It ships in a <template>; site.js swaps it in at phone widths, so only one
    -- drawing is ever in the document and the wide one remains without scripts.
    narrow_svg = string.format('<template class="chart-narrow"><svg class="chart-narrow" viewBox="0 0 %d %s" width="%d" height="%s" role="group" aria-label="%s">%s</svg>',
      NARROW_W, num(narrow_height), NARROW_W, num(narrow_height), esc(summary(spec, rows)), table.concat(narrow_body)) .. "</template>"
  end
  local keys = { "c1", "c2" }
  if spec.kind == "dumbbell" then keys = { "c1s", "c1" } end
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
