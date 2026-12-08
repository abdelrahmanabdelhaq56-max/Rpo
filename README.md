# 2D Industrial Robot: Hierarchical Transformations

A Computer Graphics project that draws an articulated 2D robot on an HTML5 Canvas using hand-written 3×3 homogeneous transformation matrices. No graphics libraries are used.

## Features

- Root (torso) control: translate X/Y, rotate, uniform scale
- Head rotation around a neck pivot
- Two-joint arms (shoulder → elbow) and legs (hip → knee)
- Three animations: Wave, Walk, Jump
- Reset button
- Live display of the root transformation matrix (3×3)

## Files

| File | Purpose |
|------|---------|
| `index.html` | Page layout: control panel, canvas, matrix table, legend |
| `style.css` | Styling for the panel, sliders, buttons, canvas |
| `script.js` | Matrix math, robot hierarchy, rendering, UI, animation loop |

## How to Run

1. Put the three files in the same folder.
2. Open `index.html` in any modern browser. No server or installation is needed.

## Theory

### Homogeneous 2D matrices

Every transformation is a 3×3 matrix stored as a row-major array of 9 numbers.

```
Translation(tx, ty)      Rotation(θ)              Scaling(sx, sy)
| 1  0  tx |             | cosθ  -sinθ  0 |       | sx  0   0 |
| 0  1  ty |             | sinθ   cosθ  0 |       | 0   sy  0 |
| 0  0  1  |             | 0      0     1 |       | 0   0   1 |
```

`Mat3.multiply(a, b)` computes `a × b`. The order matters because matrix multiplication is not commutative.

### Hierarchy (parent → child)

Each child's matrix is its parent's matrix multiplied by the child's local transform:

```
M_torso    = T(root) × R(torsoAngle) × S(scale)
M_head     = M_torso × T(0, -70) × R(headAngle)
M_shoulder = M_torso × T(±58, -48) × R(shoulderAngle)
M_elbow    = M_shoulder × T(0, 58) × R(elbowAngle)
M_hip      = M_torso × T(±25, 68) × R(hipAngle)
M_knee     = M_hip × T(0, 62) × R(kneeAngle)
```

Rotating a parent therefore moves all its children, which is how a real articulated body behaves. Rotating the shoulder moves the elbow and hand, and scaling the torso scales the whole robot.

### Canvas connection

Canvas `setTransform(a, b, c, d, e, f)` expects a column-major layout. The function `setMatrix(m)` converts the row-major matrix:

```js
ctx.setTransform(m[0], m[3], m[1], m[4], m[2], m[5]);
```

After this call, every shape is drawn in the local coordinates of its joint. The pivot sits at (0, 0) and the limb is drawn from the pivot outward.

## Code Structure (`script.js`)

1. **`Mat3`**: `identity`, `translation`, `rotation`, `scaling`, `multiply`
2. **`setMatrix` / `updateMatrixDisplay`**: apply a matrix to the canvas and show the root matrix
3. **`state`**: all slider values in one object, restored from `initialState` on reset
4. **Drawing helpers**: `drawGrid`, `drawBox`, `drawPivot`
5. **`render()`**: builds each matrix in order (torso, head, arms, legs) and draws each part
6. **Controls**: a `controls` array binds each slider to `state` and its label
7. **`loop()`**: `requestAnimationFrame` loop that updates `state` for the active animation

## Controls

| Section | Sliders | Range |
|---------|---------|-------|
| Torso | Translate X / Y | ±200 / ±150 |
| | Rotate | -45° to 45° |
| | Scale | 0.5 to 1.5 |
| Head | Neck rotate | -40° to 40° |
| Arms | Shoulder, Elbow (left/right) | See `index.html` |
| Legs | Hip, Knee (left/right) | Hip ±55°, Knee 0–85° |

Moving any slider stops the running animation.

## Animations

| Animation | Behaviour |
|-----------|-----------|
| Wave | Left arm raised, elbow oscillates, head sways |
| Walk | Hips and shoulders swing in opposite phase, knees bend on the lifted leg, small vertical bounce |
| Jump | Torso rises and falls, arms swing up, knees bend on landing |

Each animation is a sine function of `time`, written into `state` every frame.

## Live Matrix

The table shows the root matrix `T × R × S`. The root pivot is at the canvas center (375, 290), offset by the Translate sliders.

## Possible Extensions

- Show per-joint matrices (head, elbow, knee)
- Mouse dragging of joints
- Walking across the canvas
- Inverse kinematics for the arms
