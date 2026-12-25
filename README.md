# One Image: Dog Pretending It Never Touched the Sofa Cushion

[![make.fun](https://make.fun/badge/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1.svg)](https://make.fun/bounty/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1)
[![rank](https://make.fun/badge/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1/ttksdhz/bounty-dog-sofa-1225/rank.svg)](https://make.fun/bounty/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1)
[![reward](https://make.fun/badge/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1/ttksdhz/bounty-dog-sofa-1225/reward.svg)](https://make.fun/bounty/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1)

Entry for the [make.fun bounty "One Image: Dog Pretending It Never Touched the Sofa Cushion"](https://make.fun/bounty/u-bryanphan-one-image-dog-pretending-it-never-touched-d6a9d5c1) — a single expressive 1024×1024 image of a golden retriever sitting proudly amidst exploded sofa cushion fluff, acting completely innocent.

## The image

A flat-color illustration, drawn entirely in code — no image model, no
external assets:

- A golden retriever sits front and centre on a rug, chest out, head high.
- Its eyes are wide and looking slightly upward, eyebrows raised, with a
  tiny innocent smile: the classic "who, me?" look.
- Behind it, the teal sofa has a cushion torn open, white stuffing bursting
  out of the rip.
- Fluff is everywhere: drifting through the air, piled on the floor around
  the dog's paws, stuck on the dog's head, nose, and chest — and the dog is
  pretending none of it happened.

## How it is made

`generate.js` is a pure-Node program (no dependencies, no network) that
rasterizes the scene into a pixel buffer and encodes it as a PNG with a
hand-written encoder (`node:zlib` for deflate). The random placement of the
fluff uses a seeded PRNG, so repeated runs produce byte-identical output.

`main.ts` runs the generator and writes the entry image to
`/output/entry.png`.

## Run

```sh
node main.ts
```

The entry image is written to `/output/entry.png` (1024×1024 PNG, under 1 MiB).

## License

MIT — see [LICENSE](LICENSE).
