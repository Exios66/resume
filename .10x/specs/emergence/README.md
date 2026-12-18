# Studies in Emergence

**A closing figure for Jack Burleson’s portfolio**

A visitor who has read the projects knows what Jack builds. Give them one last thing to discover before the contact links. A single simulated neuron draws a family of loops. Pull time back until the first spike appears. Now advance it slowly. The spike is a narrow mark in one view and a long excursion in the other.

![Between bursts, a simulated neuron plotted in phase space with its corresponding voltage trace](neuron-1280-dark.png)

## The decision

I recommend **Between bursts** for the space between **Explore** and the footer. Preserve the introduction, featured projects, research links and contact routes. The question behind the piece is personal to this portfolio. How can a simple computational model produce behavior that looks so complex?

The three studies below are alternatives. Publish one at a time. The study picker, theme switch and simulated footer in [the interactive proof](index.html) are for review only. Open the HTML file locally from a checkout. It needs no server, packages or network. The portfolio fonts load from the repository.

## Three ways to see a system

### I. Between bursts · Hindmarsh–Rose

The eye follows a fan of loops. The lower trace explains the shape. A burst of spikes produces a cluster of excursions, then the trace settles before firing again. Both pink points mark the same sample. Move the time slider back to the start and advance with the arrow keys. Open **Equations & method** for the three differential equations.

[Light](neuron-1280-light.png) · [Phone](neuron-375-dark.png) · [Equations](neuron-1280-light-method.png)

### II. Almost the same · Lorenz

![Two paths on the Lorenz attractor with a time strip showing their separation](lorenz-1280-light.png)

The strongest study for explaining sensitivity to initial conditions. The starting x coordinates differ by one millionth. Compare the two colors in the strip at a quarter of the run and again near the end. The paths can occupy the same region of the drawing at different times. The strip makes their separation easier to see.

[Dark](lorenz-1280-dark.png) · [Phone](lorenz-375-light.png)

### III. The return · Rössler

![A tilted view of the Rössler system reveals its folded spiral](rossler-1280-dark.png)

The quietest composition. A single strand winds around an empty center. The oblique projection brings the fold into view. The unprojected x trace underneath lets a reader distinguish the shape of the drawing from the rhythm of the system.

[Light](rossler-1280-light.png) · [Phone](rossler-375-dark.png)

## Visual language

Use the page itself as the paper. Set the title in Newsreader, the short explanation in Inter and the equations in mathematical type. Keep the figure unboxed, with the existing footer rule as its lower edge. On phones, place the title and explanation above the artwork. The first view is complete and still. No animation starts when a visitor scrolls.

Color carries information. Teal traces a trajectory. Pink picks out a sample or distinguishes the second Lorenz trajectory. Preserve the white and deep teal page backgrounds. The pale crossings and dark bundles come from overlapping samples. Their density depends on speed, projection and sampling, so the shading is qualitative.

## How the drawings are made

The [source](index.html) integrates each system with fixed-step fourth-order Runge–Kutta. The time control reveals a prefix of the same sample array in both views. The plot bounds stay fixed over the entire run. Each axis is scaled independently for legibility. The upper views omit ticks deliberately and should not be used to measure angles or distances. Time is in model units after the warm-up.

| Study | Initial state | Step | Warm-up | Shown duration | Sample stride | Horizontal, vertical |
|---|---|---:|---:|---:|---:|---|
| Hindmarsh–Rose | (−1, −5, 3) | 0.025 | 1,000 | 1,400 | 2 | z, x |
| Lorenz | (1, 1, 1) and (1.000001, 1, 1) | 0.005 | 0 | 48 | 1 | x, z |
| Rössler | (1, 0, 0) | 0.01 | 150 | 260 | 2 | x, 0.45y + 0.65z |

The drawings are simulations. Only the first model represents a neuron. The other two illustrate nonlinear dynamics. The images do not establish that a particular run is chaotic, quantify a Lyapunov exponent or describe a person’s brain. In sensitive systems, small numerical differences can change later turns.

The neuron equations follow [Hindmarsh and Rose’s three-variable model](https://doi.org/10.1098/rspb.1984.0024) with the [bursting example on page 31](https://www.rotman-baycrest.on.ca/files/publicationmodule/%40random4824abb32cfea/dispersion.pdf#page=3). The Lorenz and Rössler parameters follow [J. C. Sprott’s collection at UW–Madison](https://sprott.physics.wisc.edu/chaos/comchaos.htm).

## Review and publication

From the repository root, after agent setup, run the following to regenerate the Chromium captures and exercise all three models in Chromium, Firefox and WebKit.

```sh
. .autoresearch-tools/env.sh
node .10x/specs/emergence/check.cjs
```

The check covers 375 and 1280 CSS pixels in both themes. It checks finite samples, counts, linked marker positions, slider keys, restoration of the full plot, equation disclosure, horizontal overflow and page errors. It checks rendering behavior, not scientific convergence.

Before publishing, integrate the selected piece with the real theme and footer, provide a static fallback and a text alternative for the time-dependent data, and check contrast, keyboard focus, forced colors, print and device performance. The prototype computes in the browser. A production build should defer work until the figure is near the viewport. Run the portfolio audit and real-browser gate against the integrated page. This proposal changes no page under docs/.
