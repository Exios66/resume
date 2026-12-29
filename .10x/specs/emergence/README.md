# Studies in Emergence

**A closing figure for Jack Burleson’s portfolio**

**The Eternal Return** pairs a question from Nietzsche with a drawing of the Lorenz system. Would you welcome every detail of your life happening again? Two paths trace familiar shapes. Their histories separate. The tension between exact repetition and a return to familiar territory is the point of the piece.

![The Eternal Return, two trajectories and their histories](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/lorenz-1280-dark.png?raw=true)

## The decision

Place one figure after **Explore** and before the contact links. Keep the introduction, projects and research links in their existing order. The [interactive proof](index.html) opens on Lorenz. Open the file locally from a checkout to use the portfolio fonts. The model picker, theme switch, Explore text and simulated footer provide review context only.

**Scroll down** to draw the paths and back up to unwind them. On a screen that fits the entire preview, the finished drawing appears immediately. The standalone preview maps the available scroll distance from 25% to 100% of the simulation. On the site, that distance would be local to the figure entering view.

**Move Time** with the pointer or arrow keys to take control. The markers and text alternative identify the current sample in each view. **Follow scroll** returns control to the page. Reduced motion and forced colors start with the complete drawing and leave time under manual control. No timer runs in the background.

## Three ways to see a system

### I. Between bursts · Hindmarsh–Rose

The eye follows a fan of loops. The lower trace explains the shape. A burst of spikes produces a cluster of excursions, then the trace settles before firing again. Both pink points mark the same sample. Move the time slider back to the start and advance with the arrow keys. Open **Equations & method** for the three differential equations.

[Light](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/neuron-1280-light.png) · [Phone](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/neuron-375-dark.png) · [Equations](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/neuron-1280-light-method.png)

### II. The Eternal Return · Lorenz

![Two paths on the Lorenz attractor with a time strip showing their separation](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/lorenz-1280-light.png?raw=true)

The opening question paraphrases Friedrich Nietzsche’s *The Gay Science*, §341. The mathematical comparison illustrates sensitivity to initial conditions. The starting x coordinates differ by one millionth. Compare the two colors in the strip at a quarter of the run and again near the end. The paths can occupy the same region of the drawing at different times. The strip makes their separation easier to see.

[Halfway](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/lorenz-1280-dark-mid.png) · [Phone](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/lorenz-375-light.png)

### III. A fold in time · Rössler

![A tilted view of the Rössler system reveals its folded spiral](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/rossler-1280-dark.png?raw=true)

Try the [overhead view](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/rossler-1280-dark-overhead.png), then rotate **Tilt** from 0° to 90°. A single strand winds around an empty center. The oblique projection brings the fold into view. The unprojected x trace underneath lets a reader distinguish the shape of the drawing from the rhythm of the system.

[Light](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/rossler-1280-light.png) · [Phone](https://github.com/Exios66/resume/blob/ec2f3ac9714de683acebf11aa4fe99ecb9ecdd04/specs/emergence/rossler-375-dark.png)

## Visual language

Use the page itself as the paper. Set the title in Newsreader, the short explanation in Inter and the equations in mathematical type. Keep the figure unboxed, with the existing footer rule as its lower edge. On phones, place the title and explanation above the artwork. Leave the paths still whenever scrolling stops.

Color carries information. Teal traces a trajectory. Pink picks out a sample or distinguishes the second Lorenz trajectory. Preserve the white and deep teal page backgrounds. The pale crossings and dark bundles come from overlapping samples. Their density depends on speed, projection and sampling, so the shading is qualitative.

## How the drawings are made

The [source](index.html) integrates each system with fixed-step fourth-order Runge–Kutta. The time control reveals a prefix of the same sample array in both views. The plot bounds stay fixed over the entire run and through rotation. Each axis is scaled independently for legibility. The upper views omit ticks deliberately and should not be used to measure angles or distances. Time is in model units after the warm-up.

| Study | Initial state | Step | Warm-up | Shown duration | Sample stride | Horizontal, vertical |
|---|---|---:|---:|---:|---:|---|
| Hindmarsh–Rose | (−1, −5, 3) | 0.025 | 1,000 | 1,400 | 2 | z, x |
| Lorenz | (1, 1, 1) and (1.000001, 1, 1) | 0.005 | 0 | 48 | 1 | x, z |
| Rössler | (1, 0, 0) | 0.01 | 150 | 260 | 2 | x, y cos(α) + z sin(α), default α = 54° |

The drawings are simulations. Only the first model represents a neuron. The other two illustrate nonlinear dynamics. The images do not establish that a particular run is chaotic, quantify a Lyapunov exponent or describe a person’s brain. In sensitive systems, small numerical differences can change later turns.

The neuron equations follow [Hindmarsh and Rose’s three-variable model](https://doi.org/10.1098/rspb.1984.0024) with the [bursting example on page 31](https://www.rotman-baycrest.on.ca/files/publicationmodule/%40random4824abb32cfea/dispersion.pdf#page=3). The Lorenz and Rössler parameters follow [J. C. Sprott’s collection at UW–Madison](https://sprott.physics.wisc.edu/chaos/comchaos.htm).

## Review and publication

From the repository root, after agent setup, run the following to regenerate the Chromium captures and exercise all three models in Chromium, Firefox and WebKit.

```sh
. .autoresearch-tools/env.sh
node .10x/specs/emergence/check.cjs
```

The check covers 375 and 1280 CSS pixels in both themes. It checks scroll reversal and manual override, reduced motion, projection changes, finite samples, linked marker positions, slider keys, exact canvas restoration, visible equations, horizontal overflow and page errors. It checks rendering behavior, not scientific convergence.

Before publishing, integrate the selected piece with the real theme and footer, provide a static fallback and a text alternative for the time-dependent data, and check contrast, keyboard focus, forced colors, print and device performance. The prototype computes in the browser. A production build should defer work until the figure is near the viewport. Run the portfolio audit and real-browser gate against the integrated page. This proposal changes no page under docs/.
