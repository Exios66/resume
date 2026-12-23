-- Run from the repository root: lua tests/lua/test_site.lua
-- Minimal Pandoc/Quarto doubles exercise the real filter without rendering pages.
local native_image = pandoc and pandoc.image
pandoc = {
  image = native_image or { size = function(bytes)
    assert(bytes:sub(1, 2) == string.char(255, 216), "Expected JPEG fixture bytes")
    return {width = 2880, height = 1800}
  end },
  RawBlock = function(format, text)
    return { format = format, text = text }
  end,
  walk_block = function(block, filter)
    local function walk(value)
      if type(value) ~= "table" then return value end
      if value.src then return filter.Image(value) end
      for key, child in pairs(value) do
        if type(child) == "table" then value[key] = walk(child) end
      end
      return value
    end
    return walk(block)
  end,
  RawInline = function(format, text)
    return { tag = "RawInline", format = format, text = text }
  end,
  Str = function(text) return { tag = "Str", text = text } end,
  utils = {
    stringify = function(el)
      local out = {}
      for _, item in ipairs(el.content or {}) do
        out[#out + 1] = item.text or (item.tag == "Space" and " ")
          or pandoc.utils.stringify(item)
      end
      return table.concat(out)
    end,
  },
}
dofile("scripts/filters/site.lua")

local function contains(text, fragment)
  assert(text:find(fragment, 1, true), "Missing HTML fragment: " .. fragment)
end

local destinations = {
  "index.html", "about.html", "projects/index.html",
  "research.html", "resume.html", "search.html",
}

local cases = {
  { input = "index.qmd", prefix = "", current = "index.html" },
  { input = "about.qmd", prefix = "", current = "about.html" },
  { input = "research.qmd", prefix = "", current = "research.html" },
  { input = "resume.qmd", prefix = "", current = "resume.html" },
  { input = "projects/index.qmd", prefix = "../", current = "projects/index.html" },
  { input = "projects/mailroom-ml.qmd", prefix = "../", current = "projects/index.html" },
  { input = "projects/nested/study.qmd", prefix = "../../", current = "projects/index.html" },
  -- Writing lives in the footer, which marks the current page there instead of in the menu.
  { input = "writing/index.qmd", prefix = "../", footer_current = "writing/index.html" },
  { input = "writing/post.qmd", prefix = "../", footer_current = "writing/index.html" },
  -- A similarly named directory or page must not activate a navigation item.
  { input = "projects-archive/study.qmd", prefix = "../" },
  { input = "writing-old/index.qmd", prefix = "../" },
  { input = "about-extra.qmd", prefix = "" },
  { input = "nested/about.qmd", prefix = "../" },
  { input = "resume.qmd.bak", prefix = "" },
  { input = "", prefix = "" },
}

local function check(case, root, absolute, empty)
  local input = case.input
  if absolute then input = root .. "/" .. input end
  quarto = { doc = { input_file = input }, project = { directory = root } }
  local first = { text = "Original heading" }
  local second = { text = "Original paragraph" }
  local meta = { title = "Preserved metadata" }
  local doc = { blocks = empty and {} or { first, second }, meta = meta }
  local result = Pandoc(doc)
  assert(result == doc, "Filter must return the document")
  assert(result.meta == meta, "Metadata must be preserved")
  assert(#result.blocks == (empty and 2 or 4), "Exactly two wrapper blocks expected")
  if not empty then
    assert(result.blocks[2] == first and result.blocks[3] == second,
           "Original content must remain between the wrappers, in order")
  end
  local header = result.blocks[1]
  local footer = result.blocks[#result.blocks]
  assert(header.format == "html" and footer.format == "html")
  contains(header.text, '<nav class="site-nav" aria-label="Main">')
  contains(header.text, '<main id="main">')
  contains(header.text, '<li hidden><button type="button" class="theme-toggle" aria-label="Switch theme">')
  contains(header.text, '<use href="#i-sun"/>')
  contains(header.text, '<use href="#i-moon"/>')
  contains(header.text, '<span class="i-sun" hidden><svg class="icon" width="1em" height="1em"')
  contains(header.text, '<span class="i-moon"><svg class="icon" width="1em" height="1em"')
  assert(not header.text:find("<symbol", 1, true), "The sprite is not between the header and <main>")
  contains(footer.text, '<symbol id="i-github"')
  local _, sprites = (header.text .. footer.text):gsub('<svg width="0" height="0"', "")
  assert(sprites == 1, "Exactly one icon sprite per page")
  assert(not header.text:find("<!--", 1, true), "No HTML comments in output")
  assert(footer.text:find("</footer>", 1, true) < footer.text:find('id="i-github"', 1, true),
         "Sprite follows the footer")

  contains(header.text, 'class="site-title" href="' .. case.prefix .. 'index.html"')
  contains(footer.text, '</main>')
  contains(footer.text, '<footer class="site-footer">')
  contains(footer.text, '<script src="' .. case.prefix .. 'assets/js/site.js" defer></script>')
  contains(footer.text, 'href="https://quarto.org"')
  contains(footer.text, '<p class="privacy-note" hidden>This site uses Microsoft Clarity, which records clicks, scrolling and sessions to show how pages are used and may set cookies (<a href="https://privacy.microsoft.com/privacystatement">Microsoft Privacy Statement</a>). It is off if your browser sends Global Privacy Control or Do Not Track.</p>')
  for _, destination in ipairs(destinations) do
    contains(header.text, 'class="nav-link" href="' .. case.prefix .. destination .. '"')
  end
  assert(not header.text:find("writing/index.html", 1, true), "Writing is not in the main menu")
  local _, footer_active = footer.text:gsub('aria%-current="page"', "")
  assert(footer_active == (case.footer_current and 1 or 0), "Unexpected footer current count for " .. tostring(input))
  contains(footer.text, '<a href="' .. case.prefix .. 'writing/index.html"' .. (case.footer_current and ' aria-current="page"' or "") .. '>Writing</a>')
  -- Search announces its keyboard shortcut and shows the key cap beside the label.
  contains(header.text, 'data-search-shortcut="/"')
  contains(header.text, '<kbd class="key-hint" aria-hidden="true" hidden>/</kbd>')
  local _, active_count = header.text:gsub('aria%-current="page"', "")
  assert(active_count == (case.current and 1 or 0), "Unexpected active navigation count for " .. tostring(input))
  if case.current then
    contains(header.text, 'href="' .. case.prefix .. case.current .. '" aria-current="page"')
  end
end

for _, case in ipairs(cases) do
  check(case, "", false, false)
  check(case, "/project with spaces", false, false)
  check(case, "/project with spaces", true, false)
end
check({ input = "index.qmd", prefix = "", current = "index.html" }, "", false, true)
-- Missing Quarto path values are treated as an unknown root-level page.
check({ prefix = "" }, nil, false, true)
print("Site filter unit tests passed")

assert(#RawBlock({ format = "html", text = "<!-- src: notes.md -->" }) == 0, "Comment block should be removed")
assert(#RawInline({ format = "html", text = " <!-- a\nb --> " }) == 0, "Comment inline should be removed")
assert(RawBlock({ format = "html", text = "<div></div>" }) == nil, "Markup should be kept")
local mixed = RawBlock({ format = "html", text = "<!-- a --><div></div>" })
assert(mixed.text == "<div></div>", "Markup after a comment should be kept")
local between = RawBlock({ format = "html", text = "<!-- before --><div>Content</div><!-- after -->" })
assert(between.text == "<div>Content</div>", "Markup between comments should be kept")
assert(#RawBlock({ format = "html", text = "<!-- a -->\n<!-- b -->" }) == 0, "Only comments should be removed")
assert(RawBlock({ format = "latex", text = "<!-- a -->" }) == nil, "Non-HTML raw should be kept")
assert(RawBlock({ format = "html", text = '<script>var s = "<!-- x -->";</script>' }) == nil, "Script content should be kept")
local inline = RawInline({ format = "html", text = "<!-- a --><span>b</span>" })
assert(inline.text == "<span>b</span>", "Inline markup after a comment should be kept")
local before_pre = RawBlock({ format = "html", text = "<!-- note --><pre>code</pre>" })
assert(before_pre.text == "<pre>code</pre>", "Comment outside pre should be removed")
local around = RawBlock({ format = "html", text = "<PRE><!-- kept --></PRE><!-- gone --><p>x</p>" })
assert(around.text == "<PRE><!-- kept --></PRE><p>x</p>", "Comment inside pre should be kept")
local scripted = RawBlock({ format = "html", text = '<script>a("<!-- k -->")</script>\n<!-- n -->' })
assert(scripted.text == '<script>a("<!-- k -->")</script>\n', "Comment after script should be removed")
local prefix = RawBlock({ format = "html", text = "<prefix-el><!-- n --></prefix-el>" })
assert(prefix.text == "<prefix-el></prefix-el>", "Tags that only start with pre are not protected")
assert(RawBlock({ format = "html", text = "<!-- open" }) == nil, "Unclosed comment should be left alone")
print("comment stripping ok")

-- Both callbacks share the comment policy. Exercise identical cases so an inline
-- regression cannot hide behind coverage of blocks (or vice versa).
local comment_cases = {
  { label = "source note", text = "<!-- src: notes.md -->", remove = true },
  { label = "empty comment", text = "<!---->", remove = true },
  { label = "blank comment", text = "<!-- -->", remove = true },
  { label = "multiline note", text = "<!-- a\nb -->", remove = true },
  { label = "surrounding whitespace", text = "\t\r\n <!-- a\r\nb --> \n\t", remove = true },
  { label = "markup inside a note", text = "<!-- <div>not published</div> -->", remove = true },
  { label = "punctuation and Unicode", text = "<!-- Résumé: 100% [a-b] -->", remove = true },
  { label = "consecutive notes", text = "<!-- a -->\n<!-- b -->", remove = true },
  { label = "empty raw element", text = "" },
  { label = "whitespace only", text = " \t\n" },
  { label = "ordinary text", text = "Published text" },
  { label = "HTML block", text = "<div>Published text</div>" },
  { label = "HTML inline", text = "<span>Published text</span>" },
  { label = "SVG diagram", text = '<svg><text>Pipeline</text></svg>' },
  { label = "escaped comment", text = "&lt;!-- example --&gt;" },
  { label = "unclosed comment", text = "<!-- unfinished" },
  { label = "closing delimiter only", text = "notes -->" },
  { label = "invalid opening delimiter", text = "<!- notes -->" },
  { label = "invalid closing delimiter", text = "<!-- notes ->" },
  { label = "text before a note", text = "Published <!-- note -->", expect = "Published " },
  { label = "text after a note", text = "<!-- note --> Published", expect = " Published" },
  { label = "markup before a note", text = "<div>Published</div><!-- note -->", expect = "<div>Published</div>" },
  { label = "markup after a note", text = "<!-- note --><div>Published</div>", expect = "<div>Published</div>" },
  -- A raw HTML element can contain both comments and visible content. Only the
  -- comment spans are removed; the rest of the element is published.
  { label = "markup between notes", text = "<!-- before --><div>Published</div><!-- after -->", expect = "<div>Published</div>" },
  { label = "text between notes", text = "<!-- before -->Published<!-- after -->", expect = "Published" },
}

local comment_failures = {}
local comment_checks = 0
for _, handler in ipairs({ { name = "RawBlock", callback = RawBlock },
                           { name = "RawInline", callback = RawInline } }) do
  local function check_comment(format, case)
    local element = { format = format, text = case.text }
    local result = handler.callback(element)
    comment_checks = comment_checks + 1
    local removed = type(result) == "table" and next(result) == nil
    local correct
    if case.expect then
      correct = result == element and element.text == case.expect
    else
      correct = case.remove and removed or (not case.remove and result == nil)
      assert(element.format == format and element.text == case.text,
             handler.name .. " must not change an element it removes or keeps")
    end
    if not correct then
      comment_failures[#comment_failures + 1] = handler.name .. ": " .. case.label
        .. (case.expect and " should keep only its content"
            or case.remove and " should be removed" or " should be preserved")
    end
  end
  for _, case in ipairs(comment_cases) do check_comment("html", case) end
  for _, format in ipairs({ "latex", "markdown", "org", "HTML", "html5", "" }) do
    check_comment(format, { label = "comment syntax in " .. format, text = "<!-- keep literally -->" })
  end
end
assert(#comment_failures == 0, "Comment filter failures:\n" .. table.concat(comment_failures, "\n"))
print("Comment filter unit tests passed (" .. comment_checks .. " cases)")

-- ---------------------------------------------------------------- icon decoration
local function str(t) return { tag = "Str", text = t } end
local SPACE = { tag = "Space" }
local function link(target, classes, ...)
  return { tag = "Link", target = target, classes = classes or {}, content = { ... } }
end
local function html_of(content)
  local out = {}
  for _, item in ipairs(content) do out[#out + 1] = item.text or (item.tag == "Space" and " " or "?") end
  return table.concat(out)
end
local function uses(content, name)
  return html_of(content):find('<use href="#i-' .. name .. '"/>', 1, true) ~= nil
end

-- Every icon name used by the filter has a symbol in the sprite, and ids are i-prefixed.
local sprite_html = Pandoc({ blocks = {} }).blocks[2].text
local used = {}
for _, name in ipairs({ "book-open", "file-text", "code", "play", "arrow-left", "arrow-right",
                        "arrow-up-right", "download", "map-pin", "sun", "moon", "layers", "brain",
                        "scale", "waves", "database", "gauge", "chart-line", "globe", "github", "linkedin", "mail" }) do
  contains(sprite_html, '<symbol id="i-' .. name .. '"')
  used[name] = true
end
local _, symbols = sprite_html:gsub("<symbol ", "")
assert(symbols == 22, "Unexpected icon count: " .. symbols)

-- The new database symbol must render a shape, not just resolve to an empty id.
local database_symbol = sprite_html:match('(<symbol id="i%-database".-</symbol>)')
assert(database_symbol, "Missing database symbol")
local _, database_symbols = sprite_html:gsub('<symbol id="i%-database"', "")
assert(database_symbols == 1, "Database symbol must be defined exactly once")
contains(database_symbol, 'viewBox="0 0 24 24"')
contains(database_symbol, 'fill="none" stroke="currentColor"')
assert(database_symbol:find("<ellipse ", 1, true) and database_symbol:find("<path ", 1, true),
       "Database icon must contain its cylinder geometry")

-- project-nav labels
for label, icon in pairs({ ["Case study"] = "book-open", ["Technical report"] = "file-text",
                           ["Code"] = "code", ["Live demo"] = "play", ["Live site"] = "play" }) do
  assert(nav_icon_name(label) == icon, label)
  assert(nav_icon_name("  " .. label:lower() .. " ") == icon, label .. " is case and space tolerant")
end
assert(nav_icon_name("Something else") == nil and nav_icon_name(nil) == nil and nav_icon_name("") == nil)
local tab = decorate_nav_link(link("x.html", {}, str("Case"), SPACE, str("study")))
assert(uses(tab.content, "book-open") and html_of(tab.content):find("Case study", 1, true))
local plain_tab = decorate_nav_link(link("x.html", {}, str("Other")))
assert(#plain_tab.content == 1, "Unknown tab labels are left alone")

-- back links
local back = decorate_link(link("index.qmd", { "back" }, str("\u{2190}"), SPACE, str("All"), SPACE, str("projects")))
assert(uses(back.content, "arrow-left") and html_of(back.content):find("All projects", 1, true))
assert(not html_of(back.content):find("\u{2190}", 1, true), "Leading arrow is replaced")
local glued = decorate_link(link("index.qmd", { "back" }, str("\u{2190}All")))
assert(uses(glued.content, "arrow-left") and html_of(glued.content):find("All", 1, true))
local no_arrow = decorate_link(link("index.qmd", { "back" }, str("Back")))
assert(#no_arrow.content == 1, "Back links without an arrow are unchanged")
local empty_back = decorate_link(link("index.qmd", { "back" }))
assert(#empty_back.content == 0, "Empty back links do not fail")
local more = decorate_link(link("p.qmd", { "more" }, str("All"), SPACE, str("projects"), SPACE, str("\u{2192}")))
assert(uses(more.content, "arrow-right") and not html_of(more.content):find("\u{2192}", 1, true))

-- external links
local ext = decorate_link(link("https://example.com/x", {}, str("Example")))
assert(uses(ext.content, "arrow-up-right") and html_of(ext.content):find("icon-ext", 1, true))
for _, skip in ipairs({ "https://exios66.github.io/resume/about.html", "https://exios66.github.io/resume",
                        "index.qmd", "#top", "mailto:a@b.co", "" }) do
  local l = decorate_link(link(skip, {}, str("Text")))
  assert(#l.content == 1, "No icon for " .. skip)
end
assert(is_external_href("https://exios66.github.io/degen-llms/"), "Sibling Pages sites are external")
assert(not is_external_href(nil))
local with_image = decorate_link(link("https://example.com", {}, { tag = "Image", text = "img" }))
assert(#with_image.content == 1, "Links around images are left alone")
for _, class in ipairs({ "btn", "chip" }) do
  local l = decorate_link(link("https://example.com/", { class }, str("Go")))
  assert(#l.content == 1, class .. " links get no external icon")
end
assert(decorate_link(nil) == nil, "nil link")
local no_target = { tag = "Link", classes = {}, content = { str("x") } }
assert(decorate_link(no_target) == no_target and #no_target.content == 1, "Link without target")
local lookalike = decorate_link(link("https://exios66.github.io/resumes/", {}, str("x")))
assert(uses(lookalike.content, "arrow-up-right"), "A sibling path that only starts like /resume is external")

-- contact links
local cases_contact = {
  { "https://www.linkedin.com/in/jackjburleson", "linkedin" },
  { "https://github.com/Exios66", "github" },
  { "https://github.com/Exios66/", "github" },
  { "mailto:jackjburleson@proton.me", "mail" },
  { "assets/Jack_Burleson_Resume.pdf", "download" },
  { "https://exios66.github.io/resume/", "globe" },
  { "https://exios66.github.io/resume/projects/", nil },
  { "https://github.com/Exios66/degen-llms", nil },
  { "https://github.com/Exios66x", nil },
  { "resume.qmd", nil },
}
for _, c in ipairs(cases_contact) do
  assert(contact_icon_name(c[1]) == c[2], "contact icon for " .. c[1])
end
assert(contact_icon_name(nil) == nil)
local chip = decorate_link(link("https://github.com/Exios66", { "chip" }, str("github.com/Exios66")))
assert(uses(chip.content, "github"))

-- headings
local group = decorate_header({ tag = "Header", classes = { "group-title" },
  content = { str("Document"), SPACE, str("intelligence") } })
assert(uses(group.content, "layers"))
for text, icon in pairs({ ["Behavioral machine learning"] = "brain", ["LLM agent design"] = "scale",
                          ["Side projects & interests"] = "waves", ["Data engineering & visualization"] = "database",
                          ["Cognitive neuroscience"] = "brain", ["Insurance pricing"] = "gauge",
                          ["Quantitative finance"] = "chart-line", ["Graduate research"] = "book-open",
                          ["More work"] = "layers" }) do
  local h = decorate_header({ tag = "Header", classes = { "group-title" }, content = { str(text) } })
  assert(uses(h.content, icon), text)
end
local unmatched = decorate_header({ tag = "Header", classes = { "group-title" }, content = { str("Other") } })
assert(#unmatched.content == 1)
local card_head = decorate_header({ tag = "Header", classes = {},
  content = { link("p.qmd", {}, str("Project")) } })
assert(uses(card_head.content[1].content, "arrow-right"), "Single-link headings get a nudging arrow")
local ext_head = decorate_header({ tag = "Header", classes = {}, content = { link("https://example.com", {}, str("X")) } })
assert(#ext_head.content[1].content == 1, "External single-link headings are left alone")
local text_head = decorate_header({ tag = "Header", classes = {}, content = { str("Plain") } })
assert(#text_head.content == 1)

-- Data-engineering group names match case-insensitively from the start of the label.
for _, label in ipairs({ "Data engineering", "DATA ENGINEERING & VISUALIZATION",
                         "dAtA eNgInEeRiNg & visualization", "Data engineering projects" }) do
  assert(group_icon_name(label) == "database", "Database icon for " .. label)
end
for _, label in ipairs({ "", "Data", "Data engineer", "Data visualization",
                         "Metadata engineering", "Applied data engineering", "Other" }) do
  assert(group_icon_name(label) == nil, "No group icon for " .. label)
end
assert(group_icon_name(nil) == nil, "Missing group label has no icon")
assert(group_icon_name("Big data & distributed systems") == "layers", "Distributed-systems group reuses an existing icon")


-- Pandoc splits the real heading into inlines. Preserve their order and the heading's attributes.
local data_content = { str("Data"), SPACE, str("engineering"), SPACE, str("&"), SPACE, str("visualization") }
local data_classes = { "wide", "group-title" }
local data_attributes = { ["data-section"] = "projects" }
local data_heading = { tag = "Header", level = 2, identifier = "data-engineering-visualization",
  classes = data_classes, attributes = data_attributes, content = data_content }
assert(decorate_header(data_heading) == data_heading, "Decoration returns the original heading")
assert(data_heading.level == 2 and data_heading.identifier == "data-engineering-visualization")
assert(data_heading.classes == data_classes and data_heading.attributes == data_attributes)
assert(#data_heading.content == #data_content + 1, "Exactly one icon is prepended")
assert(data_heading.content[1].tag == "RawInline" and data_heading.content[1].format == "html")
assert(uses({ data_heading.content[1] }, "database"), "Database icon precedes the label")
contains(data_heading.content[1].text, 'width="1em" height="1em"')
contains(data_heading.content[1].text, 'aria-hidden="true" focusable="false"')
for i, inline in ipairs(data_content) do
  assert(data_heading.content[i + 1] == inline, "Heading inline preserved at " .. i)
end

-- Matching words alone must not decorate ordinary headings or partial class names.
for _, heading_classes in ipairs({ {}, { "group-title-extra" }, { "page-title" } }) do
  local content = { str("Data engineering & visualization") }
  local h = { tag = "Header", classes = heading_classes, content = content }
  assert(decorate_header(h) == h and h.content == content and #h.content == 1,
         "Only group-title headings get the database icon")
end
for _, content in ipairs({ {}, { str("Applied data engineering") } }) do
  local h = { tag = "Header", classes = { "group-title" }, content = content }
  assert(decorate_header(h) == h and h.content == content, "Unmatched group headings are unchanged")
end

-- Formatting inside a label must not hide the new group from the filter.
local emphasis = { tag = "Emph", content = { str("Data") } }
local strong = { tag = "Strong", content = { str("engineering") } }
local formatted_content = { emphasis, SPACE, strong, SPACE, str("& visualization") }
local formatted = { tag = "Header", classes = { "group-title" }, content = formatted_content }
decorate_header(formatted)
assert(#formatted.content == #formatted_content + 1 and uses(formatted.content, "database"),
       "Formatted data-engineering headings get exactly one database icon")
for i, item in ipairs(formatted_content) do
  assert(formatted.content[i + 1] == item, "Inline formatting is preserved")
end

-- A linked group label takes precedence over the ordinary single-link heading arrow.
for _, target in ipairs({ "index.qmd#data", "https://example.org/data" }) do
  local group_link = link(target, {}, str("Data engineering"))
  local original_content = group_link.content
  local heading = { tag = "Header", classes = { "group-title" }, content = { group_link } }
  decorate_header(heading)
  assert(#heading.content == 2 and uses({ heading.content[1] }, "database"))
  assert(heading.content[2] == group_link and group_link.target == target,
         "Linked group label and destination are preserved")
  assert(group_link.content == original_content and #group_link.content == 1,
         "Group label must not gain a navigation arrow")
end

-- If Pandoc cannot stringify a heading, leave the new group untouched.
local saved_utils = pandoc.utils
for _, unavailable in ipairs({ {}, false }) do
  pandoc.utils = unavailable
  local content = { str("Data engineering") }
  local heading = { tag = "Header", classes = { "group-title" }, content = content }
  assert(decorate_header(heading) == heading and heading.content == content,
         "Missing stringify support must not add an icon or lose the heading")
end
pandoc.utils = saved_utils

-- location chip
local place = decorate_span({ tag = "Span", classes = { "chip" }, content = { str("Madison, WI") } })
assert(uses(place.content, "map-pin"))
local other_chip = decorate_span({ tag = "Span", classes = { "chip" }, content = { str("Remote") } })
assert(#other_chip.content == 1)
-- "A · B · C" labels: one span per part, each later part led by its separator, text unchanged
pandoc.Space = function() return { tag = "Space" } end
pandoc.Attr = function(id, classes) return { identifier = id, classes = classes } end
pandoc.Span = function(content, attr) return { tag = "Span", content = content, classes = attr.classes } end
local space = { tag = "Space" }
local label = decorate_span({ tag = "Span", classes = setmetatable({ "kicker" }, { __index = table }),
  content = { str("Simulation"), space, str("·"), space, str("runs"), space, str("in"), space, str("the"),
    space, str("browser") } })
local run = label.content[1].content[1]
assert(label.classes[2] == "segs" and label.content[1].classes[1] == "seg-line" and run.classes[1] == "seg-run")
assert(#run.content == 2, "two parts")
assert(pandoc.utils.stringify(run.content[1]) == "Simulation")
assert(run.content[2].content[2].classes[1] == "sep" and pandoc.utils.stringify(run.content[2].content[2]) == "·")
assert(pandoc.utils.stringify(run.content[2]) == " · runs in the browser", pandoc.utils.stringify(run.content[2]))
local plain = decorate_span({ tag = "Span", classes = setmetatable({ "kicker" }, { __index = table }),
  content = { str("Capstone"), space, str("project") } })
assert(#plain.content == 3 and plain.classes[2] == nil, "labels without a separator are left alone")
-- every icon self-sizes, so a missing stylesheet cannot blow it up to the 300x150 SVG default
assert(icon_html("code") == '<svg class="icon" width="1em" height="1em" aria-hidden="true" focusable="false">'
  .. '<use href="#i-code"/></svg>', icon_html("code"))
assert(icon_html("arrow-up-right", "icon-ext"):find('class="icon icon-ext" width="1em" height="1em"', 1, true))
-- project covers: the motif is inlined first, marked decorative, and an unknown slug fails loudly
local card = add_cover({ attributes = { cover = "wave-laboratory" },
  classes = setmetatable({ "card" }, { __index = table }), content = { "body" } })
assert(card.content[1].text:find('^<div class="card%-cover" aria%-hidden="true"><svg viewBox="0 0 320 120"'), card.content[1].text:sub(1, 80))
assert(card.content[2] == "body" and card.classes[2] == "has-cover" and card.attributes.cover == nil)
local headed = add_cover({ attributes = { cover = "neuron-atlas" }, classes = setmetatable({ "card" }, { __index = table }),
  content = { { t = "Header" }, "body" } })
assert(headed.content[1].t == "Header" and headed.content[2].text:find("card%-cover"), "the heading stays first so the card keeps its id")
assert(add_cover({ attributes = {}, classes = {}, content = {} }) == nil, "cards without a cover are untouched")
assert(not pcall(add_cover, { attributes = { cover = "no-such-project" }, classes = {}, content = {} }))
assert(not pcall(add_cover, { attributes = { cover = "../secret" }, classes = {}, content = {} }))
local opening = page_cover({ attributes = { cover = "loss-ledger" }, classes = { "page-cover" }, content = {} })
assert(opening.text:find('^<div class="card%-cover page%-cover" aria%-hidden="true"><svg viewBox="0 0 320 120"'), opening.text:sub(1, 80))
assert(not pcall(page_cover, { attributes = {}, classes = { "page-cover" }, content = {} }), "a page cover must name its project")
print("icon decoration ok")

-- Per-project schema.org data: one-level case studies get it; the index and nested pages do not.
quarto = { doc = { input_file = "projects/digital-mailroom.qmd" }, project = { directory = "" } }
local schema_doc = { blocks = {}, meta = { description = 'A "capstone" & <script>',
  image = "https://example.test/card.png" } }
local schema_footer = Pandoc(schema_doc).blocks[2].text
local schema_json = schema_footer:match('<script type="application/ld%+json">(.-)</script>')
assert(schema_json, "project schema must be present")
assert(schema_json:find('"@context":"https://schema.org"', 1, true))
assert(schema_json:find('"@type":"CreativeWork"', 1, true))
assert(schema_json:find('"name":"Digital Mailroom"', 1, true))
assert(schema_json:find('"url":"https://exios66.github.io/resume/projects/digital-mailroom.html"', 1, true))
assert(schema_json:find('"description":"A \\"capstone\\" & \\u003cscript>"', 1, true), schema_json)
assert(schema_json:find('"image":"https://example.test/card.png"', 1, true))
assert(schema_json:find('"author":{"@type":"Person","name":"Jack J. Burleson"', 1, true))
assert(schema_json:find('"isPartOf":{"@type":"WebSite","name":"Jack J. Burleson"', 1, true))

quarto = { doc = { input_file = "index.qmd" }, project = { directory = "" } }
local root_footer = Pandoc({ blocks = {}, meta = {} }).blocks[2].text
assert(not root_footer:find('"@type":"CreativeWork"', 1, true), "root pages keep only the site Person schema")
quarto = { doc = { input_file = "projects/digital-mailroom/report.qmd" }, project = { directory = "" } }
local report_footer = Pandoc({ blocks = {}, meta = {} }).blocks[2].text
assert(not report_footer:find('"@type":"CreativeWork"', 1, true), "nested pages keep only the site Person schema")
print("project schema ok")

-- Pager and schema for Loss Ledger: it sits between Telematics and Crypto Signal Research,
-- as in projects/index.qmd, and gets its own CreativeWork data.
quarto = { doc = { input_file = "projects/loss-ledger.qmd" }, project = { directory = "" } }
local ll_doc = { blocks = { { t = "Div", classes = { "page" }, content = {} } },
  meta = { description = "A reserving backtest in SQL" } }
local ll = Pandoc(ll_doc)
local ll_page = ll.blocks[2]
local ll_last = ll_page.content[#ll_page.content]
assert(ll_last and ll_last.text, "Loss Ledger must get a project pager")
local ll_pager = ll_last.text
contains(ll_pager, '<a class="pager-prev" href="../projects/mailroom-reloaded.html" rel="prev">')
contains(ll_pager, '<span class="pager-name">Mailroom Reloaded</span>')
contains(ll_pager, '<a class="pager-next" href="../projects/telematics-risk.html" rel="next">')
contains(ll_pager, '<span class="pager-name">Telematics Risk Model</span>')
local ll_json = ll.blocks[#ll.blocks].text:match('<script type="application/ld%+json">(.-)</script>')
assert(ll_json, "Loss Ledger schema must be present")
contains(ll_json, '"@type":"CreativeWork"')
contains(ll_json, '"name":"Loss Ledger"')
contains(ll_json, '"url":"https://exios66.github.io/resume/projects/loss-ledger.html"')
print("loss ledger pager and schema ok")

-- AI Build-out Ledger is registered between Crypto Signal Research and MapReduce Reloaded.
quarto = { doc = { input_file = "projects/ai-build-out-ledger.qmd" }, project = { directory = "" } }
local ai = Pandoc({ blocks = { { t = "Div", classes = { "page" }, content = {} } },
  meta = { description = "A record of AI share prices" } })
local ai_page = ai.blocks[2]
local ai_pager = ai_page.content[#ai_page.content].text
contains(ai_pager, '<a class="pager-prev" href="../projects/crypto-signal-research.html" rel="prev">')
contains(ai_pager, '<a class="pager-next" href="../projects/mapreduce-reloaded.html" rel="next">')
-- Each arrow stands on the side it points to: before the previous name, after the next one.
assert(ai_pager:find('rel="prev"><svg[^>]*><use href="#i%-arrow%-left"/></svg><span class="pager%-text">'), "the back arrow comes first")
assert(ai_pager:find('MapReduce Reloaded</span></span><svg[^>]*><use href="#i%-arrow%-right"/></svg></a>'), "the next arrow comes last")
local ai_json = ai.blocks[#ai.blocks].text:match('<script type="application/ld%+json">(.-)</script>')
assert(ai_json, "AI Build-out Ledger schema must be present")
contains(ai_json, '"name":"AI Build-out Ledger"')
contains(ai_json, '"url":"https://exios66.github.io/resume/projects/ai-build-out-ledger.html"')
print("ai build-out ledger pager and schema ok")

-- LLM Island is registered after Wave Laboratory.
quarto = { doc = { input_file = "projects/llm-island.qmd" }, project = { directory = "" } }
local island = Pandoc({ blocks = { { t = "Div", classes = { "page" }, content = {} } },
  meta = { description = "An agent simulation" } })
local island_page = island.blocks[2]
local island_pager = island_page.content[#island_page.content].text
contains(island_pager, '<a class="pager-prev" href="../projects/wave-laboratory.html" rel="prev">')
contains(island_pager, '<a class="pager-next" href="../projects/aeroglobe.html" rel="next">')
local island_json = island.blocks[#island.blocks].text:match('<script type="application/ld%+json">(.-)</script>')
assert(island_json, "LLM Island schema must be present")
contains(island_json, '"@type":"CreativeWork"')
contains(island_json, '"name":"LLM Island"')
contains(island_json, '"url":"https://exios66.github.io/resume/projects/llm-island.html"')
print("llm island pager and schema ok")

-- Real image headers under Quarto's bundled Lua, without browser/network access.
quarto = { doc = { input_file = "projects/neuron-atlas.qmd" }, project = { directory = "." } }
local function study_image()
  return {src = "neuron-atlas/figures/steering-studio.jpg", attributes = {width = "100%"}}
end
local first_image = prepare_content_image(study_image(), true)
assert(first_image.attributes.loading == "eager")
assert(first_image.attributes.decoding == "async")
assert(first_image.attributes.width == "2880" and first_image.attributes.height == "1800")
local later_image = prepare_content_image(study_image(), false)
assert(later_image.attributes.loading == "lazy")
assert(later_image.attributes.decoding == "async")
assert(later_image.attributes.height == "1800")
local missing_ok = pcall(prepare_content_image, {src = "missing.jpg", attributes = {}}, true)
assert(not missing_ok, "Missing local image must stop the build")
local open = io.open
io.open = function() error("External images must not access files or the network") end
for _, src in ipairs({"https://example.invalid/a.jpg", "//example.invalid/a.jpg", "data:image/png;base64,AAAA"}) do
  local remote = prepare_content_image({src = src, attributes = {}}, false)
  assert(remote.attributes.loading == "lazy")
  assert(remote.attributes.width == nil)
end
io.open = open
-- A lead image loads eagerly; later images and below-heading first images stay lazy.
local function paragraph_with_image()
  return {t = "Para", content = {study_image()}}
end
for _ = 1, 2 do
  local doc = {blocks = {paragraph_with_image(), paragraph_with_image()}, meta = {}}
  Pandoc(doc)
  assert(doc.blocks[2].content[1].attributes.loading == "eager")
  assert(doc.blocks[3].content[1].attributes.loading == "lazy")
end
local below_heading = {blocks = {
  {t = "Header", level = 2, content = {}},
  paragraph_with_image(),
}, meta = {}}
Pandoc(below_heading)
assert(below_heading.blocks[3].content[1].attributes.loading == "lazy",
  "A first image below the first section heading must stay lazy")
local nested = {blocks = {{t = "Div", content = {
  {t = "Header", level = 2, content = {}},
  paragraph_with_image(),
}}}, meta = {}}
Pandoc(nested)
assert(nested.blocks[2].content[2].content[1].attributes.loading == "lazy",
  "A Div-wrapped first image below the first section heading must stay lazy")
print("content image sizing and loading ok")

pandoc.Span = function(content, attr) return { tag = "Span", content = content, attr = attr } end
pandoc.Attr = function(id, classes) return { identifier = id, classes = classes } end
local range = page_range(pandoc.Str("643-659."))
assert(range[1].tag == "Span" and range[1].attr.classes[1] == "pages", "A page range must sit in a no-break span")
assert(range[1].content[1].text == "643\u{2013}659" and range[2].text == ".", "A page range must take an en dash and keep its full stop")
assert(#page_range(pandoc.Str("2-25")) == 1, "A range without punctuation must be the span alone")
local pp = page_range(pandoc.Str("(pp.\u{a0}3623-3643)."))
assert(pp[1].text == "(pp.\u{a0}" and pp[2].content[1].text == "3623\u{2013}3643" and pp[3].text == ").",
  "A range after \"pp.\" and a no-break space must keep both, and its closing bracket")
assert(page_range(pandoc.Str("2026-11")) == nil, "A pair whose first number is larger, such as a date, must be left alone")
assert(page_range(pandoc.Str("j.1468-2958.2009")) == nil, "Text that is not a bare range must be left alone")
assert(page_range(pandoc.Str("ISBN978-1000")) == nil, "A range glued to other text must be left alone")
print("note page ranges ok")
