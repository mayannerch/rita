# Clutch Security — whitepaper with voltage

## Overview

A bright technical editorial style for complex products that need to look both tangible and intelligible. Black grotesk headlines and a utilitarian sans sit on white paper with faint structural rules; cobalt appears as a reflection, a beam, or a tiny label rather than a wall of color. Sculptural machinery and tightly cropped product interfaces sit inside unusually airy compositions, with denser copy reserved for the details.

### Essentials

- A headline reads like a three-part inventory with a spotlight: PP Radio Grotesk at 68px/1.1, weight 400, −0.01em, with one phrase ink black and its peers #c9c9c9 at the same size.
- The opening is a white display plinth, not a sales split: center the headline and a 486px support measure over a roughly 780px-wide shallow orbit of pictogram discs and a single dimensional object; keep the first action in the 78px masthead. Simple SVG cutouts with stacked faces work in place of a render.
- Conversion controls look like little black keys: 6px corners, 38px in the masthead or 44px in content, and a charcoal-to-black face instead of a colored pill.
- Hairlines frame the paper as a continuous instrument panel: a 1124px rail-to-rail frame, 0.5px gray rules, 80px interior gutters and 88px chapter breathing room.
- Color arrives as a narrow optical event: white dominates the page; #004dff lives in small chips, selected tokens and a sharp beam with a pale center and grainy black falloff, not colored sections. Build the beam with a conic gradient if no art is available.
- The last word is architectural: an expanded wordmark around 870px wide in a 220px full-width white strip, 20% ink at the top fading into the bottom. Use the new product name as an SVG text mask if there is no separate wordmark.

## Colors

### Brand

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Electric cobalt | `#004dff` | `--color-signal` | accent, background | Primary taxonomy flag, selected orbital discs and narrow bands of optical light. |

### Accent

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Lilac | `#e6c5f7` | `--color-lilac` | accent, background, border | Alternate chapter flag and episode-tag outline; 20% of this hue over white inside the episode outline. |
| Ice blue | `#d9e4ff` | `--color-ice` | accent, background, border | Light chapter flag, beam core and blue episode-tag outline. The episode tag uses 20% of this hue over white inside the outline. |

### Neutral

| Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- |
| Black ink | `#000000` | `--color-ink` | text, border, action | Headlines, body, strong rules and solid parts of illustrations. |
| Charcoal key face | `#191919` | `--color-key-face` | action | Top stop of the dark action finish. |
| Secondary gray | `#6e6e6e` | `--color-secondary` | text, link | Proof captions, role lines, footer links and auxiliary actions. |
| Inactive tab gray | `#767676` | `--color-inactive` | text | Unselected demonstration labels. |
| Recessive silver | `#c9c9c9` | `--color-recessive` | text, border | Receding headline phrases and the capability-card hover edge. |
| Inset rule | `#d9d9d9` | `--color-insert-rule` | border | Slightly firmer outline around the small illustrated conversion insert. |
| Paper rule | `#dfdfdf` | `--color-rule` | border | The pale skeleton: frame rails, chapter breaks and card edges. |
| Mist | `#f9f9f9` | `--color-mist` | surface | Comparison caption trays, taxonomy panels and module filters; capability hover uses half-opacity mist over white. |
| Paper white | `#ffffff` | `--color-canvas` | background, surface, text | Uninterrupted canvas, white illustration faces and reversed type on black. |

### Page-type variants

| Only for | Name | Value | Token | Roles | Use |
| --- | --- | --- | --- | --- | --- |
| learning catalogues | Peach outline | `#ffeed9` | `--color-peach` | border | Episode taxonomy outline, with a 20% fill of the same hue over white. |
| learning catalogues | Mint outline | `#cef3dd` | `--color-mint` | border | Episode taxonomy outline, with a 20% fill of the same hue over white. |

## Typography

- **PP Radio Grotesk** — Headlines, condensed editorial hierarchies, hero support and tracking-heavy labels. Direct modern grotesk with broad, compact-looking display shapes; hierarchy comes from scale, not heavy cuts. If unavailable, use **Manrope**. Use regular for display and 600 for compact headings; preserve line breaks by adjusting measure before changing size. Font stack: "PP Radio Grotesk", "Manrope", "PP Radio Grotesk Hero Fallback", sans-serif.
- **Inter** — Navigation, actions, supporting paragraphs and functional captions. Neutral, high-x-height interface sans; working copy stays untracked. Font stack: "Inter", "Inter Fallback", sans-serif.

| Recipe | Font | Weight | Size | Line height | Tracking | Scales with viewport | Use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| display | PP Radio Grotesk | 400 | 68px | 1.1 | -0.01em | size calc(32.1px + 2.45614vw) | Opening proposition and company directory heads. |
| section-heading | PP Radio Grotesk | 400 | 56px | 1.2 | -0.01em | size calc(30.4px + 1.75439vw) | Primary chapter headings, centered or left anchored. |
| feature-heading | PP Radio Grotesk | 400 | 38px | 1.2 | 0.01em | fixed | Editorial feature row, immediately below its flag. |
| recognition-heading | PP Radio Grotesk | 400 | 32px | 1.2 | 0.01em | size calc(19.2px + 0.877193vw) | Centered heading over awards. |
| wheel-name | PP Radio Grotesk | 600 | 32px | 1.2 | -0.01em | fixed | Word labels along the cropped dial of product connections. |
| small-heading | PP Radio Grotesk | 400 | 26px | 1.2 | 0.01em | size calc(18.3px + 0.526316vw) | Footer directory and signup heads, or a learning intro deck. |
| feature-subhead | PP Radio Grotesk | 600 | 24px | 1.3 | 0.01em | fixed | Demonstration panel lead and workflow headings. |
| support | PP Radio Grotesk | 400 | 20px | 1.4 | 0.02em | fixed | Centered opening summary and full-width testimonial text. |
| tile-heading | PP Radio Grotesk | 600 | 20px | 1.3 | 0.02em | fixed | Tabbed labels, capability titles and proof-column leads. |
| body-large | Inter | 400 | 17px | 1.5 | normal | fixed | Introductory editorial body and muted centered proof caption. |
| body | Inter | 400 | 16px | 1.5 | normal | fixed | List actions, team roles and explanatory prose. |
| body-small | Inter | 400 | 15px | 1.5 | normal | fixed | Nav, card paragraphs, form text and short footer descriptions. |
| editorial-link | PP Radio Grotesk | 500 | 14px | 1.4 | 0.12em, uppercase | fixed | Underlined detail link below a showcase description. |
| directory-link | Inter | 400 | 14px | 1.5 | normal | fixed | Muted directory links and copyright. |
| button-label | Inter | 500 | 14px | 1.4 | -0.02em | fixed | Key-style calls to action. |
| badge | PP Radio Grotesk | 500 | 13px | 1.2 | 0.16em, uppercase | fixed | Reversed equipment-style badge facing a wide showcase heading. |
| comparison-caption | PP Radio Grotesk | 500 | 12px | 1.5 | 0.16em, uppercase | fixed | Centered status or a compact relative quantity at the foot of a comparison diagram. |
| micro-label | PP Radio Grotesk | 500 | 10px | 1.5 | 0.16em, uppercase | fixed | Chapter flags and episode markers. |

### Page-type variants

| Only for | Recipe | Font | Weight | Size | Line height | Tracking | Scales with viewport | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| learning intros and deep feature explainers | compact-display | PP Radio Grotesk | 400 | 62px | 1.1 | -0.01em | size calc(33.8px + 1.92982vw) | Course introduction and a narrowly set feature explainer heading. |
| company pages | company-statement | PP Radio Grotesk | 400 | 44px | 1.3 | -0.01em | fixed | Backer heading and recruiting close. |
| learning catalogues | module-heading | PP Radio Grotesk | 400 | 40px | 1.2 | 0.01em | size calc(19.5px + 1.40351vw) | Left-aligned chapter headers over video tiles. |
| feature explainers and company narratives | statement | PP Radio Grotesk | 400 | 38px | 1.3 | -0.01em | fixed | Standalone, centered thesis paragraph. |
| company directories | person-name | PP Radio Grotesk | 400 | 32px | 1.3 | -0.01em | fixed | Names beneath portraits or alongside affiliation logos. |
| learning catalogues | episode-title | PP Radio Grotesk | 600 | 18px | 1.3 | 0.01em | fixed | Single video title below its episode tag. |
| learning catalogues | duration | Inter | 500 | 13px | 1.4 | normal | fixed | White running time beside a play disc. |

Sizes are for a 1440px-wide desktop window. Recipes with a viewport formula grow and shrink with the window; use the formula (for example in `clamp()`), not the fixed pixel value.

**Notes:**

- Display and primary section heads share gently negative tracking; intermediate feature and utility headings open slightly rather than mimicking the display spacing.
- Distinguish the compact chapter flag from the long-form chapter headline: widely tracked capitals are a small annotation, not the voice of the headline.

## Layout

**Density:** Airy overall: dense records and captions sit inside larger, largely unpainted chapters.

### Spacing

**Spacing system:**

- **layout beat** 8px — Recurring step for stacks, gutters and chapter pads; button and label internals have smaller optical offsets.

| Value | Use |
| --- | --- |
| 8px | Short label-to-heading gap, footer link stacks and capability-grid gutters. |
| 16px | Body stack breathing room and small content insets. |
| 24px | Hero heading-to-deck distance and capability card inset. |
| 32px | Heading-to-paragraph or heading-to-links separation and directory gutters. |
| 48px | Grid-backed hero summary-to-art gap and learning index inset. |
| 64px | Showcase panel padding and media/proof separation. |
| 72px | Problem heading to diagram and showcase text-to-media gap. |
| 80px | Main desktop inner side gutter. |
| 88px | Standard chapter top and bottom padding. |
| 96px | Between steps in a long illustrated walkthrough. |

### Containers and grids

- **Ruled page frame**: max width 1124px · side padding 80px. Continuous centered outer rails with approximately 963px of usable interior on desktop.
- **Masthead frame**: max width 1204px · side padding 24px. Slightly wider than the ruled page; position wordmark, central menu and right conversion key.
- **Editorial alternation**: 2 columns · gap 32px. Pair a compact copy column with media up to 468px wide; justify apart and exchange visual sides between rows.
- **Footer directory**: 4 columns · gap 32px. Two rows of link groups inside the page rails.
- **Capability matrix** (only for platform overviews): 3 columns · gap 8px. Tightly spaced equal-width columns, distinct from the broad margin above the grid.
- **Video index** (only for learning catalogues): 3 columns · gap 0px · side padding 0px. Run thumbnail cells almost rail-to-rail; their own 4px inset separates the images.
- **People measure** (only for company directories): max width 796px · 3 columns · gap 0px. Center portraits in three columns; collapse affiliation lists onto a single column of the same measure.

## Corner radius

| Only for | Element | Radius |
| --- | --- | --- |
|  | Conversion keys | 6px |
|  | Chapter flags and equipment badges | 4px |
|  | Comparison trays | 5px |
|  | Discs and portrait masks | 50% |
| platform overviews and deep feature explainers | Capability cards | 10px |
| platform overview conversion tiles | Optical tiles | 8px |
| learning catalogues | Module filters | 45px |
| learning catalogues | Duration lozenges | 32px |

## Surfaces and depth

### Shadows

| Name | Value | Use |
| --- | --- | --- |
| Black key lift | `0px 2px 6px 0px rgba(0, 0, 0, 0.16)` | Soft local shadow on the dark conversion key; never an ambient card shadow. |

### Surfaces

#### White paper · level 0

**Use:** Page and underlying chapter canvas.

**CSS:** `background-color: #ffffff`

**Observed:** Nearly all large sections share the same white, including the utility footer.

**Transfer:** Separate content with rules and spacing before reaching for a fill.

#### Ruled chapter · level 1

**Use:** Stacked editorial bands inside the frame.

**CSS:** `border-inline: 0.5px solid #dfdfdf; border-top: 0.5px solid #dfdfdf; padding: 88px 80px`

**Observed:** Square outer frame, no lift; vertical rules persist even across a change in alignment.

**Transfer:** Draw a single shared boundary at each seam rather than doubling adjacent borders.

#### Comparison tray · level 1

**Use:** Status or quantified proof under each small diagram.

**CSS:** `background-color: #f9f9f9; border-radius: 5px; padding: 10px 16px; text-align: center`

**Observed:** A shallow 241px-wide strip per column; a multiplier is typeset as a tracked caption rather than a billboard number.

**Transfer:** Hold the status and the measurement in the same tray format; use comparison-caption.

#### Illustrated insert · level 1

**Use:** Self-contained conversion row at the foot of an editorial introduction.

**CSS:** `border: 0.5px solid #d9d9d9; padding: 33px 48px 33px 0; gap: 24px; overflow: hidden`

**Observed:** Dark sculptural fragments clip against the left edge, a plain paragraph sits in the middle, and the black key sits on the right.

**Transfer:** Keep the insert squat and let the art touch the edge rather than boxing it in.

#### Pale layer card · level 1

**Only for:** deep feature explainers

**Use:** Layers or entities in a complex system.

**CSS:** `background-color: #f9f9f9; border-radius: 10px; padding: 24px; overflow: hidden`

**Observed:** The left half holds a black isometric icon and a compact copy stack; right-edge geometry disappears into the card fill.

**Transfer:** Keep scope-defining copy outside the bleed; vary the geometry per layer, not the panel color.

## Components

### Masthead

**Use:** Persistent main navigation on white.

**CSS:** `position: fixed; inset: 0 0 auto; height: 78px; padding: 20px 0; box-sizing: border-box; display: flex; align-items: center; background-color: #ffffff; z-index: 50`

**Text style:** `body-small` — Inter 400 · 15px/1.5

**Observed:** Wordmark at left, short menu names in the center, compact Black key at right; no persistent icon next to every menu word. The scrolled bar is separated by a fine line.

### Black key

**Use:** Main conversion, product tour or recruiting action.

**CSS:** `display: inline-flex; align-items: center; justify-content: center; height: 44px; padding: 0 16px; gap: 6px; border-radius: 6px; background-image: linear-gradient(#191919 0%, #000000 100%); color: #ffffff; box-shadow: 0px 2px 6px 0px rgba(0, 0, 0, 0.16)`

**Text style:** `button-label` — Inter 500 · 14px/1.4 · tracking -0.02em

**Observed:** In content, a small rightward arrow follows the label. The masthead version is 38px high with 14px side padding and no arrow.

### Outline key

**Use:** Footer conversion alongside the brand promise.

**CSS:** `height: 44px; padding: 0 16px; gap: 6px; border: 1px solid #000000; border-radius: 6px; color: #000000; display: inline-flex; align-items: center; justify-content: center`

**Text style:** `button-label` — Inter 500 · 14px/1.4 · tracking -0.02em

**Observed:** Plain paper shows inside the edge; the arrow follows the conversion verb.

**States:** Declared: hover inverts to black fill and white text.

### Chapter flag

**Use:** Functional category marker attached to an editorial heading.

**CSS:** `display: inline-flex; min-height: 24px; box-sizing: border-box; border-radius: 4px; padding: 4px 10px; background-color: #004dff; color: #ffffff; align-items: center`

**Text style:** `micro-label` — PP Radio Grotesk 500 · 10px/1.5 · tracking 0.16em · uppercase

**Observed:** One label per chapter; lilac or ice blue takes ink type for the alternate categories.

### Ruled tab

**Use:** Full-width product showcase selector.

**CSS:** `height: 80px; padding: 16px; border-top: 0.5px solid #dfdfdf; border-inline: 0.5px solid #dfdfdf; color: #767676; background-color: transparent; display: flex; align-items: center; justify-content: center`

**Text style:** `tile-heading` — PP Radio Grotesk 600 · 20px/1.3 · tracking 0.02em

**Observed:** Three equal cells, not floating pills. Merge shared vertical rules.

**States:** Seen: selected label is black with a slim black underline across the whole cell.

### Newsletter field

**Use:** Footer email entry and inline signup action.

**CSS:** `width: 100%; height: 52px; box-sizing: border-box; padding: 12px 80px 16px 0; border: 0; border-bottom: 1px solid #000000; border-radius: 0px; background-color: transparent`

**Text style:** `body-small` — Inter 400 · 15px/1.5

**Observed:** A quiet text action and arrow hug the right edge of the input line; checkbox and small gray consent copy are a separate row below.

### Directory link

**Use:** Secondary navigation in the utility footer.

**CSS:** `color: #6e6e6e; transition: color 0.2s cubic-bezier(0.4, 0, 0.2, 1)`

**Text style:** `directory-link` — Inter 400 · 14px/1.5

**Observed:** Stacks under a black group title; no trailing icon in every row.

**States:** Declared: hover and active turn the label black.

### Showcase detail link

**Use:** Deeper reading after a compact product explanation.

**CSS:** `color: #000000; display: inline-flex; align-items: center`

**Text style:** `editorial-link` — PP Radio Grotesk 500 · 14px/1.4 · tracking 0.12em · uppercase

**Observed:** Underline only the letterspaced label; the arrow is separate and untracked.

### Capability card

**Only for:** platform overviews

**Use:** Overview of a discrete function with an onward link.

**CSS:** `border: 0.5px solid #dfdfdf; border-radius: 10px; padding: 24px; display: flex; flex-direction: column; gap: 64px`

**Text style:** `tile-heading` — PP Radio Grotesk 600 · 20px/1.3 · tracking 0.02em

**Observed:** Black illustrated icon in a 48px box at upper left; low in the card, a short title and body-small paragraph are separated by 8px. A single grid cell may serve as the optical conversion tile, with centered type and a Black key over the beam.

**States:** Declared: hover uses #c9c9c9 edge and rgba(249, 249, 249, 0.5) fill.

### Module filter

**Only for:** learning catalogues

**Use:** Wrapped row of module selectors.

**CSS:** `padding: 8px 16px; gap: 6px; border: 0.5px solid #dfdfdf; border-radius: 45px; background-color: #f9f9f9; display: inline-flex; align-items: center`

**Text style:** `body-small` — Inter 400 · 15px/1.5

**Observed:** All-item gets a small arrow and darker text; the module names use a hash prefix and muted ink.

**States:** Declared: hover turns the text black.

### Episode tile

**Only for:** learning catalogues

**Use:** A video entry with a readable text fallback below the thumbnail.

**CSS:** `padding: 4px; gap: 24px; display: flex; flex-direction: column`

**Text style:** `episode-title` — PP Radio Grotesk 600 · 18px/1.3 · tracking 0.01em

**Observed:** A square-corner 366×205px thumbnail precedes a text stack inset 16px. Below it: 4px-radius numbered tag with a 1px pastel outline and 20% hue wash, title, then a three-line body-small teaser. Use lilac, ice, mint and peach to group modules; never tint the whole tile. A bottom-right play/time lozenge uses duration type, a 32px radius and 20% white over the art.

### Affiliation row

**Only for:** company directories

**Use:** Board member or expert with external profile and affiliation.

**CSS:** `padding: 24px 0; gap: 16px; border-bottom: 0.5px solid #000000; display: flex; justify-content: space-between; align-items: center`

**Text style:** `person-name` — PP Radio Grotesk 400 · 32px/1.3 · tracking -0.01em

**Observed:** Name and social icon share the top line with a small divider; gray role underneath, monochrome affiliation mark aligned right. No final row separator.

## Imagery and graphics

### Orbital product sculpture

**Use:** Default opening's focal image.

**Observed:** Extruded black and white emblem or mechanism, with a cobalt upper face, above a dark granular elliptical stage that dissolves upward into white. A field of roughly twenty flat black or cobalt discs with white pictograms forms a flattened orbit and dotted outer clusters. A pale floating token sits above the sculpture; nearly all saturation is on the small faces.

**Transfer:** Make the product's relationship to its ecosystem legible as one central mechanism and a constellation of input or output symbols. A geometric abstract object is enough; it needs dimension and a clear center of gravity.

**Build:** Use an SVG viewBox around 780×388. Draw a 448×313 stage field with a dark ellipse and a feathered upper edge, add fine monochrome noise clipped to the field, and stack three offset cutout path faces in black, white and cobalt around the center. Project the top as an ellipse or an oblique plate. Set 48×32 discs on staggered shallow elliptical tracks, with an offset white rim, fine black outer edge and a handful of cobalt faces. Give the focal object a small 10px-blurred contact shadow; leave the perimeter white.

### Grain-cut optical beam

**Use:** Large conversion accent and concentrated corner treatment for an action tile.

**Observed:** A narrow prism of cobalt, icy light and black falls across white, with three sharply converging black rays on the opposite side. It appears above the copy in the integration scene, at the lower-right edge of a feature close, and as a corner streak within a platform action tile.

**Transfer:** Use this as a single localized lighting event; change its angle to keep the headline and key on clean paper.

**Build:** In the broad scene, set a clipped conic gradient origin about 19% across and 51% down. Over a narrow wedge ramp transparent to cobalt, then ice for the 3–4 degree glint, back through cobalt to black and to transparent. Add a second softly feathered black fan underneath and clip a low-opacity grayscale SVG noise layer to both wedges. Draw three divergent black triangular hairlines from the same vanishing point toward the opposite edge, with successively thicker bases. For a closing panel, move the origin below the bottom edge, so only the lower-right spectrum enters.

### Cropped product records

**Use:** Editorial capability art and the tabbed showcase.

**Observed:** Crisp native stats, tables, source lists or lineage rows directly on white. Small singly outlined count tiles lead into a larger record table; edge rows and columns dissolve to paper. Only functional badges, vendor marks and risk ticks contribute strong color inside the UI.

**Transfer:** Show one usable slice of the new product, not a tiny entire dashboard in a floating device. If no interface exists, build a plausible abstract panel with a few count tiles and sample record rows.

**Build:** Use faint outlines around a single row of compact counter cells and a wide table below, with one or two columns of small status marks. Place a white gradient mask over the far right or bottom of the illustration to soften the implied continuation without reducing contrast on explanatory text.

### Integration dial

**Use:** Counterweight to left-aligned conversion copy under the optical beam.

**Observed:** A right-hand arc of tilted monochrome integration marks and names; one row faces front and reads in full ink. Neighbors rotate and fade; pale dial ticks and a small black disc draw the eye to the current row.

**Transfer:** Map compatible inputs, outputs or partners to the wheel. Use monochrome pictograms and names even without partner artwork.

**Build:** Place marks on an oversized SVG circle centered beyond the visible right side. Use a five-row window around the horizontal tangent, rotate labels progressively away from that tangent, and taper opacity to roughly a third at the ends. Add a parallel arc of hairline ticks and a central indicator dot. Clip within the white chapter.

### Fading wordmark

**Use:** Final site-wide brand signature after the copyright line.

**Observed:** A broad pale gray logo silhouette, approximately 870×231px, is centered near the bottom of a 220px white strip and clipped; its upper halves read clearly while the lower halves melt into paper.

**Transfer:** Scale the new brand's wordmark to a similar share of the canvas, or typeset the product name as the silhouette. Keep it separate from utility navigation.

**Build:** Use a full-width 220px strip with overflow hidden. Center an SVG wordmark or text mask about 60% of the desktop canvas width, with a near 870px maximum. Fill with a vertical black-to-transparent gradient at 0.2 group opacity, holding the bottom 40% transparent, and position the art low so the bottom disappears at the viewport edge.

### Isometric control object

**Only for:** platform and deep feature openings

**Use:** Product metaphor below a centered title and deck.

**Observed:** A pen-outline machine on a very faint diamond grid with white tops, solid black sidewalls, engraved ticks or cables and one blue illuminated face. The machine sits in a 632×290px media field, not a card.

**Transfer:** Represent the product as a router, selector or assembly of tiles as appropriate, using black linework, enough black fill to ground it and just one energized part.

**Build:** Draw a low isometric cuboid in SVG from three white/ink polygons with a black outline. Add raised square keys or stacked rings, repeating black ticks, and a white–cobalt–black gradient only on one sidewall. Behind it, place two diagonal sets of fine gray lines about 55px apart and mask with a broad radial fade to white.

### Layer card geometry

**Only for:** deep feature explainers

**Use:** Decorative right-edge relief inside Pale layer cards.

**Observed:** Partial spheres, wedges and stairs in grainy grayscale, clipped hard at the upper-right edge and dissolving into the lower part of the card. The little left-side icons remain sharp and literal.

**Transfer:** Vary the cutout per entity but keep the same right-side staging.

**Build:** Clip two or three shaded SVG polygons and a radial-gradient sphere to the rightmost quarter; use a top-black-to-mist mask and fine clipped monochrome noise. Extend individual shapes past the right edge.

### Learning thumbnail

**Only for:** learning catalogues

**Use:** Episode previews against a white editorial index.

**Observed:** Mostly black 16:9 cards with white short titles at left and either a cool-toned medium presenter shot or a compact colored editorial drawing at right. Keep a discreet upper-right mark and lower-right duration; the white below stays entirely separate.

**Transfer:** Photograph a consistent presenter in a cool, softly lit studio, or use one small concept vignette per title; retain the black title field with square edges.

### Studio portraits and mission sculpture

**Only for:** company pages

**Use:** Give the mission and the directory separate kinds of imagery.

**Observed:** Mission art is a white cylindrical cutaway with black sides and fine ink edges, topped by a cobalt sphere, on a shallow blue and black reflective ellipse. Directory portraits are small circular shoulder-up photos, lit plainly against neutral backdrops with subdued real color.

**Transfer:** Use the same extruded shape language as the product for the mission, then switch to consistent studio headshots for people: no cards or gradient frames around their faces.

### Icons

**Observed:** Black isometric outline-and-solid pictograms for large capability markers, often in a 48px box; small 18px pictograms lead feature links, right chevrons follow them, and 24px monochrome social marks stand alone. Thin outlined UI icons and functional colors belong inside the records.

**Transfer:** Draw a coherent face-and-side silhouette for feature icons and reduce each to one recognizable symbol in small link rows; use a simple right arrow on larger CTA labels.

## Section recipes

How recurring sections are built.

### First screen: Orbital opening

**Observed:** Masthead occupies the first 78px; the centered white frame starts around y=140px on a 1440px desktop. A 734px headline box holds the display as two balanced lines, visible glyphs occupying just over half the 1124px frame. One phrase is black and the others silver without changing weight or size. Put the two-line 486px support measure 24px below. Back to front: white paper and hairline rails, a softly dissolving charcoal ground, a roughly 150px central sculpture with rim light, then distributed blue/black tokens across about 780px of width. The title, support, complete scene and masthead key fit within 900px; the next band and its trust caption just begin, but the logos are below. There is no competing button in the central hero stack.

**Transfer:** Write short parallel phrases with a natural two-line wrap and show a new product as a simple mechanism with orbital glyphs. For a platform or single-feature page, keep the title all black and swap in the Isometric control object 48px below the deck. For a company opening, put a 68px centered title above a split mission-text/sculpture row. For learning, start with a breadcrumb then left-align compact-display, deck and two short paragraphs; the module selector follows instead of the art.

**Avoid:** No side-by-side hero pitch and full dashboard, no full-bleed gradient, and no two hero CTAs under the support line.

**Text style:** `display` — PP Radio Grotesk 400 · 68px/1.1 · tracking -0.01em

### Comparative proof band

**Observed:** On a Ruled chapter, center a section-heading within roughly 690px, then leave 72px above a three-way diagram. Use fine rules, plain white pictorial space and a Comparison tray per column. Social proof uses a separate quiet treatment: 17px gray caption, 32px gap to a 40px-high logo row; the late recognition band uses recognition-heading with a 64px gap to compact grayscale badges.

**Transfer:** Compare meaningful states using real product quantities or statuses, then handle third-party validation separately using optically equal logos. Let the measured claim sit low as a caption rather than enlarging it into a KPI wall.

**Text style:** `section-heading` — PP Radio Grotesk 400 · 56px/1.2 · tracking -0.01em

### Editorial introduction with diagram

**Observed:** In a Ruled chapter, set the section-heading in a narrow left stack above body-large copy with 32px separation. At right a tracked 13px uppercase introduction line sits above 48px-high outlined nodes connected in a vertical chain. Close the unit with the Illustrated insert.

**Transfer:** Explain the underlying mechanism in a schematic with only a few labeled nodes, then give the reader a discrete action strip.

**Text style:** `section-heading` — PP Radio Grotesk 400 · 56px/1.2 · tracking -0.01em

### Alternating product chapters

**Observed:** Start with a centered section-heading; each Ruled chapter then uses the Chapter flag, feature-heading 8px below it and link rows 32px farther down. Keep an approximately 468px product fragment on the opposite side, and reverse the next row. A platform walkthrough variant keeps copy left, records right, and marks the sequence with a fine left rail and a black position dot; its compact heads use feature-subhead.

**Transfer:** Make each chapter answer a different product question, each through one record or relationship. In long step-by-step treatments, choose the rail variant so readers can follow a stable text column.

**Text style:** `feature-heading` — PP Radio Grotesk 400 · 38px/1.2 · tracking 0.01em

### Tabbed close-up

**Observed:** Left-aligned section-heading and a small opposing black equipment badge sit above the Ruled tab row. Below, a 256px copy stack uses feature-subhead, body-small and Showcase detail link; gap 72px to the broader Cropped product records art. Allow a right-edge fade across the far columns.

**Transfer:** Use for true peer modes, with a matching artwork state per tab. Preserve one visual anchor, such as the line of count tiles, across modes.

**Text style:** `section-heading` — PP Radio Grotesk 400 · 56px/1.2 · tracking -0.01em

### Optical conversion scene

**Observed:** The beam occupies the top of the 1124px scene and points down toward a left-aligned section-heading and Black key. The Integration dial balances it on the right; beneath, three unboxed 305px proof columns sit 24px apart. In the wide feature-close variant, center heading and key in an approximately 441px bordered near-white panel and push the rays into the lower corners. The platform variant instead frames centered copy and key with pale floating logos and puts three icon-led assurances below a rule.

**Transfer:** Pair the optical hit with one action and keep the text zone clean. Use the wide center variant for a single feature with no ecosystem dial; use a limited orbit of symbol marks for an adoption or compatibility message.

**Text style:** `section-heading` — PP Radio Grotesk 400 · 56px/1.2 · tracking -0.01em

### Utility footer and aftermark

**Observed:** Inside the white rails and 80px gutters, begin 64px down with a two-part utility row: mark, short descriptor, Outline key and social icons on the left, 468px-wide signup on the right. Then use two rows of four link groups with Directory links, small monochrome trust badges in the last group, and a centered gray copyright. The Fading wordmark sits beyond the rails in its own full-width strip.

**Transfer:** Keep the utility footer independent of the preceding conversion or final content. Retain the architectural wordmark finish even when the directory is short.

**Text style:** `small-heading` — PP Radio Grotesk 400 · 26px/1.2 · tracking 0.01em

### Capability and layer grids

**Only for:** platform overviews and deep feature explainers

**Observed:** Platform matrix sits 64px below a centered section-heading; five Capability cards and one centered optical action tile make a 3-by-2 matrix. In a feature explainer, short question cards belong under a centered statement and small prompt, followed by a compact-display heading opposite narrow body prose. Below that pair, Pale layer cards form three columns over two wider columns; a final plain benefits trio uses vertical rules, not matching cards.

**Transfer:** Use the question grid to articulate a problem, the pale layer grid to map a system, and the unboxed trio to state outcomes. Do not turn all three into one undifferentiated card style.

**Text style:** `section-heading` — PP Radio Grotesk 400 · 56px/1.2 · tracking -0.01em

### Modular editorial catalogue

**Only for:** learning catalogues

**Observed:** Within the white frame, place Module filters in a wrapped 48px-inset row with horizontal hairlines. Each module header has 40px vertical and 48px side padding; its small numbered tag leads the module-heading. Episode tiles then nearly touch the frame rails and use three columns.

**Transfer:** For a training series or video library, group topics in editorial chapter blocks. Let the last chapter give a useful conclusion before the global footer, rather than inserting a separate big sales panel.

**Text style:** `module-heading` — PP Radio Grotesk 400 · 40px/1.2 · tracking 0.01em

### People and affiliation sequence

**Only for:** company pages

**Observed:** Center a display heading above a portrait matrix on the People measure; keep role and social mark directly below each name. Place two narrow prose columns below; a centered statement breaks the tempo before the Affiliation rows, monochrome backer marks and expert list. The close is a centered company-statement with a Black key 32px beneath.

**Transfer:** Show people first, then organization validation using unboxed names and affiliations. End the narrative with a direct invitation suited to that company.

**Text style:** `display` — PP Radio Grotesk 400 · 68px/1.1 · tracking -0.01em

## Page flow

**Storyline:** Promise → clarify the product or problem → show how it works → substantiate it → offer a next step where appropriate → utility footer and fading aftermark.

### Flagship marketing landing; the default visual mode

1. **Promise** — Orbital opening: three-part type and a sculptural ecosystem.
2. **Social proof and problem** — Muted logo strip followed by a three-way comparison with tracked caption trays.
3. **Mechanism** — Editorial introduction, schematic chain and illustrated action strip.
4. **Demonstration** — Alternating category chapters and tabbed close-up, then three approach propositions.
5. **Adoption and authority** — Optical conversion scene with integration dial and unboxed proof; customer quote with logo selector, then grayscale recognition marks.
6. **Closing utilities** — Newsletter and outlined conversion, directory, trust badges, copyright and fading wordmark.

**Transfer:** Use the orbital stage and optical accents to make the new product tangible; arrange explanation and proof around the questions a new customer actually asks.

### Platform overview; enumerate functions and explain implementation

1. **Promise** — Centered all-black title, deck and isometric control object on a dissolving grid.
2. **Capabilities** — Tight card matrix capped by one optical CTA tile.
3. **Product demonstration** — Sequential rail and black position dot link compact left text to right record crops.
4. **Closing call** — Centered heading, deck and action among pale ecosystem marks above three assurances.
5. **Closing utilities** — White directory and newsletter, then the full-width fading wordmark.

**Transfer:** Show a stable progression of real product operations rather than writing several versions of the same value proposition.

### Deep feature explainer; define the gap and make the solution concrete

1. **Promise** — Short stacked display and deck over isometric controls.
2. **Problem** — Centered heading and thesis, question cards and one soft gray concluding pill.
3. **Mechanism and benefits** — Split heading/prose, three-over-two layer grid and vertically ruled outcomes trio.
4. **Closing call** — Single focused CTA framed by a cobalt-and-black fan in the lower corners.
5. **Closing utilities** — Newsletter, directory and fading wordmark.

**Transfer:** Start from a question the audience cannot answer today, and make each layer of the remedy visually distinct.

### Learning index; make dense content easy to browse

1. **Orientation** — Breadcrumb, left-set display and deck, two short intro paragraphs.
2. **Navigation** — Quiet wrapped module filters held between hairlines.
3. **Editorial chapters** — Numbered module heads and three-column episode art with consistent duration and tag placement.
4. **Closing content** — A practical concluding module leads directly into shared newsletter, directory and fading wordmark.

**Transfer:** Allow a module to wrap naturally to a second row and end on useful content; the footer already carries conversion.

### Company credibility and recruiting

1. **Mission** — Centered large title over a compact split featuring an extruded sculpture.
2. **People and rationale** — Circular portrait matrix, two-column origin story and centered mission statement.
3. **Institutional proof** — Board and expert affiliation rows separated by a monochrome backer strip.
4. **Closing call** — Centered statement and one recruiting action.
5. **Closing utilities** — Newsletter and directory under the invitation, then copyright and fading wordmark.

**Transfer:** Let names and credentials do the work; a short role line and affiliation logo require no raised card.

## Writing

Plain-spoken and declarative, with the occasional clipped flourish. Technical credibility comes from naming what is visible, connected or controlled, not from superlatives.

**Do not copy:** Do not reuse the original brand name or logo, proprietary artwork or names, customer and partner marks, endorsements, attributed quotes, awards, integration counts or security claims. The examples illustrate cadence, not approved copy.

- **Addressing the reader:** Use direct verbs and speak to the reader's environment or work. Reserve first-person plural for mission, founder experience and invitation; product descriptions name the thing doing the work.
- **Rhythm:** Alternate terse fragments with precise explanatory sentences. Headlines can use repeated nouns and full stops; decks move quickly from coverage to mechanism.

| Role | Pattern | Typical length | Examples of the pattern |
| --- | --- | --- | --- |
| Opening display | Repeat a simple grammatical shape across three peer subjects and punctuate each beat. | Three short phrases | “Every Identity. Every Agent. Every Secret.” |
| Section thesis | Name the problem as a short contrast; turn the second sentence into the sting. | Two compact clauses | “They Exist Everywhere. They're Managed Nowhere.” |
| Supporting line | Pair visibility or action with the concrete question it resolves. | Two short sentences | “See every identity, agent, and secret. Know what each one can do.” |
| Mechanism card | Name a capability in a few words; explain its practical effect beneath it in plain terms. | One to four words for the title | “Full Forensic Record” |
| Episode heading | Use a pointed observation or a memorable idiom; save technical terms for the teaser. | Three to seven words | “The Fixes That Aren't”<br>“Map the Mess” |
| Primary action | Use a concrete verb and expected next screen; add an understated arrow in content. | Two to five words | “Book a demo”<br>“Open Positions ->” |

**Words and phrasing to use:** Every …; Full context; in one place; from … to …; See … Know …; specific actions, sources and outcomes

**Avoid:** revolutionary; world-class by default; seamless transformation; generic empowerment language; exclamation marks in chapter heads

**Rules:**

- When claiming breadth, immediately name what the breadth covers.
- Put one practical outcome or contrast in each chapter title rather than repeating the product category.
- Make the next action literal: show a tour, book a conversation, open a role list.
- Let the directory labels stay conventional even when the editorial titles have personality.

## Do's and Don'ts

### Do

- Keep display and section headlines at 400, using 68px and 56px roles for the hierarchy.
- Make 0.5px rails do the work of distinguishing adjoining white chapters.
- Give an editorial media fragment about 468px of horizontal space on desktop.
- Set a 10px chapter label exactly one small spacing step above its heading.
- Keep compact CTA labels at 14px and align them to the small right arrow.
- Use the 88px chapter pad as the baseline, with smaller 64px pacing for showcase interiors and proof.
- Keep the strongest saturation localized to hardware surfaces, tiny labels and an optical accent.

### Don't

- Do not promote utility text to grotesk display size; keep directory links at 14px Inter.
- Do not put 16px or larger corners on conversion keys; the rounded module filter is a different component.
- Do not use drop shadows to separate white chapter bands or capability cards.
- Do not turn comparison caption trays into oversized colored metric cards.
- Do not render all tab labels in saturated blue or add pill backgrounds to ruled tabs.
- Do not place the aftermark behind footer links or finish with a dark footer canvas.
- Do not use pastel washes across an entire episode grid; keep the color inside the tag and the thumbnail art.

## Motion and responsive

### Motion

**Observed:**

- Declared: action and link transitions commonly use 0.2s cubic-bezier(0.4, 0, 0.2, 1); the fading wordmark and orbital disc styles declare 0.5s transitions.

**Transfer:**

- Let emphasis travel between headline phrases and corresponding pieces of the orbit without shifting the headline block. In a static version, hold one active phrase and the corresponding group of discs.
- Keep any moving dial clipped inside the instrument scene; retain the frontal label as the point of focus.

**Unknown:**

- Orbit, dial and scroll timing or choreography beyond the declared CSS.

### Responsive

**Observed:**

- Styles declare a width breakpoint at 1001px and fluid scaling for major headings.

**Transfer:**

- Below desktop, stack alternating stories with heading and copy before the records, and compress the orbit as a unit rather than allowing separate tokens to escape the edges.
- Let module selectors wrap and collapse the directory columns; keep the wordmark as a clipped proportional silhouette below the footer.

**Unknown:**

- Exact narrow-screen gutter, optical artwork layout and footer behavior.

## How to use this guide

1. Start from the Essentials and the first-screen recipe; where the guide offers variants, use the default named for a new marketing page.
2. Plan the page before building: map your content onto the section recipes and page flow, then check the plan against the Do's and Don'ts.
3. Build with the tokens and component specs; recreate signature graphics with their build recipes instead of generic decoration, and use the named font substitutes if a font is unavailable.
4. Render the page at desktop and mobile widths, compare it with the Essentials and the Don'ts, and fix the differences before you finish.
