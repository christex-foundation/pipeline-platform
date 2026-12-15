# Raydr image prompts

Prompts for the photographs on the Raydr site (brand direction N7, Gara Signal). Generate each one, then drop the file into `apps/web/public/images/` under the file name given. The page slots already point at those names; until a file exists the slot shows a stand-in.

Ask the generator for its highest resolution. Every prompt ends with the same guard line, so keep it.

The look across all of them: real places in Freetown, Sierra Leone; warm late light from one side; deep indigo shadows; one small warm marigold note somewhere in the frame (a lamp, a cloth, a cup), never a big orange area. People are working, focused and at ease. No pity imagery, no posed smiles at the camera, no laptops with visible logos.

## 1. Landing hero: `hero-maintainer.jpg`

16:9, at least 2880 x 1620.

> A software developer in her late twenties works on a laptop at a wooden table on the covered veranda of a co-working space in Freetown, Sierra Leone, early evening. Close plane: her hands on the keyboard and her face lit from the screen and from low sun coming from the right, sharp focus. Middle plane: the veranda rail, a potted plant, a second person reading on a bench, slightly soft. Far plane: the green hills above Freetown and rooftops in evening haze, soft. One light direction: warm low sun from the right, deep blue-indigo shadows on the left. The lower left third of the frame is a calm, dark, uncluttered area (shadowed wall and floor) where a headline will sit. A small marigold-orange lamp or cup is the only bright warm accent. Documentary photography, natural colour, 35mm lens, shallow depth of field. No text, no logos, no watermarks, no brand marks on the laptop.

## 2. Contributors section: `contributors-pairing.jpg`

4:5, at least 1600 x 2000.

> Two developers pair-programming at a shared table in a bright tech hub in Freetown, Sierra Leone, mid-afternoon. Close plane: one person points at the laptop screen while the other types, hands and forearms sharp. Middle plane: a whiteboard with blurred diagrams and a window frame, slightly soft. Far plane: a street and palm trees outside the window, soft. Light from a large window on the left, soft shadows falling right. An indigo resist-dyed cloth (gara) is draped over a chair back in the middle plane. Calm and focused, not posed, nobody looking at the camera. Documentary photography, natural colour, 50mm lens. No text, no logos, no watermarks, no readable screen content.

## 3. Funders and community: `community-meetup.jpg`

3:2, at least 2400 x 1600.

> A small evening meetup of about twelve developers and organisers in a community hall in Freetown, Sierra Leone. Close plane: the back of one listener's head and shoulder, out of focus, framing the shot. Middle plane: a speaker standing beside a projector screen showing a soft, unreadable slide, people seated listening, sharp. Far plane: open louvre windows and the dusk sky, soft. One light direction: warm light from the projector and ceiling lamps on the right, the room falling into indigo shadow on the left. The upper right of the frame is quiet and dark. A marigold-coloured shirt on one attendee is the only strong warm accent. Documentary photography, natural colour, slight grain. No text, no logos, no watermarks, no readable slides.

## 4. About page, the gara cloth: `gara-dyeing.jpg`

16:9, at least 2880 x 1620.

> A gara dyer in Freetown, Sierra Leone lifts a length of tie-dyed cotton cloth out of a deep indigo dye vat in an open-air yard, late morning. Close plane: her hands and forearms and the dripping cloth, sharp, the resist pattern (concentric rings) beginning to show in white against indigo. Middle plane: more dyed cloths hanging on a line, slightly soft. Far plane: a corrugated-roof wall and a mango tree, soft. Strong single light from the upper left, crisp shadows. The right third of the frame is a calm area of hanging indigo cloth in shadow where text can sit. Respectful documentary portrait of skilled work, natural colour, 50mm lens. No text, no logos, no watermarks.

## 5. About page, the place: `freetown-dusk.jpg`

21:9, at least 3360 x 1440.

> Freetown, Sierra Leone seen from the hills at dusk. Close plane: the edge of a rooftop terrace with a low wall, dark, sharp. Middle plane: the dense city of rooftops, streets and the first lights coming on. Far plane: the Atlantic and the Sierra Leone River estuary under a deep indigo sky with a last band of marigold light on the horizon. One light direction: the sunset low on the horizon behind the city. The upper half of the frame is calm indigo sky where text can sit. Landscape photography, natural colour, wide lens. No text, no logos, no watermarks.

## Using them

- Check each picture at full size before using it: hands, faces and any background text are where generators slip.
- The page crops with CSS, so keep the subject where the prompt puts it; the text areas are what the layout depends on.
- If a picture comes out too bright where the text sits, regenerate or tell me and I will move the text or deepen the overlay.
