// ========================================
// 1. WEBGL SETUP
// ========================================

const canvas = document.getElementById("robotCanvas");
const gl = canvas.getContext("webgl", { antialias: true });

if (!gl) throw new Error("WebGL is not supported");

// ========================================
// 2. SHADERS
// ========================================

const vertexShaderSource = `
attribute vec2 a_position;
uniform mat3 u_matrix;
uniform vec2 u_resolution;

void main() {
    vec3 p = u_matrix * vec3(a_position, 1.0);

    vec2 clip = vec2(
        p.x / u_resolution.x * 2.0 - 1.0,
        1.0 - p.y / u_resolution.y * 2.0
    );

    gl_Position = vec4(clip, 0.0, 1.0);
}
`;

const fragmentShaderSource = `
precision mediump float;
uniform vec4 u_color;

void main() {
    gl_FragColor = u_color;
}
`;

// ========================================
// 3. CREATE SHADERS AND PROGRAM
// ========================================

function createShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader);
        gl.deleteShader(shader);
        throw new Error(error);
    }

    return shader;
}

const program = gl.createProgram();

gl.attachShader(program, createShader(gl.VERTEX_SHADER, vertexShaderSource));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fragmentShaderSource));
gl.linkProgram(program);

if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
}

gl.useProgram(program);

// Shader locations
const positionLocation = gl.getAttribLocation(program, "a_position");
const matrixLocation = gl.getUniformLocation(program, "u_matrix");
const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
const colorLocation = gl.getUniformLocation(program, "u_color");

// Buffer setup
const buffer = gl.createBuffer();

gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.enableVertexAttribArray(positionLocation);
gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

// ========================================
// 4. TRANSFORMATION MATRICES 3x3
// ========================================

const Mat3 = {
    identity: () => [
        1, 0, 0,
        0, 1, 0,
        0, 0, 1
    ],

    translation: (x, y) => [
        1, 0, x,
        0, 1, y,
        0, 0, 1
    ],

    rotation: (deg) => {
        const r = deg * Math.PI / 180;
        const c = Math.cos(r);
        const s = Math.sin(r);

        return [
            c, -s, 0,
            s, c, 0,
            0, 0, 1
        ];
    },

    scaling: (x, y) => [
        x, 0, 0,
        0, y, 0,
        0, 0, 1
    ],

    multiply: (a, b) => {
        const result = new Array(9);

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                result[row * 3 + col] =
                    a[row * 3] * b[col] +
                    a[row * 3 + 1] * b[col + 3] +
                    a[row * 3 + 2] * b[col + 6];
            }
        }

        return result;
    }
};

// ========================================
// 5. DRAWING COLORS
// ========================================

const colors = {
    dark:   [0.20, 0.27, 0.36, 1],
    armor:  [0.28, 0.36, 0.46, 1],
    blue:   [0.01, 0.52, 0.78, 1],
    cyan:   [0.22, 0.74, 0.95, 1],
    orange: [0.92, 0.34, 0.05, 1],
    black:  [0.04, 0.08, 0.14, 1],
    white:  [1, 1, 1, 1],
    grid:   [0.88, 0.91, 0.94, 1],
    axis:   [0.79, 0.83, 0.88, 1]
};

// ========================================
// 6. MATRIX AND DRAW FUNCTIONS
// ========================================

function setMatrix(m) {
    gl.uniformMatrix3fv(matrixLocation, false, new Float32Array([
        m[0], m[3], m[6],
        m[1], m[4], m[7],
        m[2], m[5], m[8]
    ]));
}

function drawShape(vertices, matrix, color, mode) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.DYNAMIC_DRAW
    );

    setMatrix(matrix);
    gl.uniform4fv(colorLocation, color);
    gl.drawArrays(mode, 0, vertices.length / 2);
}

function drawBox(x, y, w, h, color, matrix) {
    const v = [
        x, y, x+w, y,
        x+w, y+h, x, y+h
    ];

    drawShape(v, matrix, color, gl.TRIANGLE_FAN);
    drawShape(v, matrix, colors.dark, gl.LINE_LOOP);
}

// Updated circle function
function drawCircle(matrix, radius, color) {
    const fillVertices = [0, 0];
    const outlineVertices = [];

    for (let i = 0; i <= 32; i++) {
        const a = i / 32 * Math.PI * 2;

        const x = Math.cos(a) * radius;
        const y = Math.sin(a) * radius;

        fillVertices.push(x, y);
        outlineVertices.push(x, y);
    }

    drawShape(fillVertices, matrix, color, gl.TRIANGLE_FAN);
    drawShape(outlineVertices, matrix, colors.white, gl.LINE_LOOP);
}

function drawPivot(matrix) {
    drawCircle(matrix, 6, colors.orange);
}

// ========================================
// 7. GRID
// ========================================

function drawGrid() {
    const v = [];

    for (let x = 0; x <= canvas.width; x += 25)
        v.push(x, 0, x, canvas.height);

    for (let y = 0; y <= canvas.height; y += 25)
        v.push(0, y, canvas.width, y);

    drawShape(v, Mat3.identity(), colors.grid, gl.LINES);

    drawShape([
        canvas.width/2, 0,
        canvas.width/2, canvas.height,
        0, canvas.height/2,
        canvas.width, canvas.height/2
    ], Mat3.identity(), colors.axis, gl.LINES);
}

// ========================================
// 8. ROBOT STATE
// ========================================

const initialState = {
    tx: 0, ty: 0, torsoAngle: 0, scale: 1,
    headAngle: 0,
    lShoulder: 0, lElbow: 0,
    rShoulder: 0, rElbow: 0,
    lHip: 0, lKnee: 0,
    rHip: 0, rKnee: 0
};

let state = { ...initialState };
let currentAnim = null;
let time = 0;

// ========================================
// 9. MATRIX DISPLAY
// ========================================

function updateMatrixDisplay(m) {
    for (let i = 0; i < 9; i++) {
        const el = document.getElementById("m" + i);

        if (el) {
            el.textContent =
                (i === 2 || i === 5)
                ? m[i].toFixed(1)
                : m[i].toFixed(2);
        }
    }
}

// ========================================
// 10. DRAW ARM (LEFT AND RIGHT)
// ========================================

function drawArm(torso, side, shoulder, elbow) {
    let upper = Mat3.multiply(
        torso,
        Mat3.translation(side * 58, -48)
    );

    upper = Mat3.multiply(upper, Mat3.rotation(shoulder));

    drawBox(-11, 0, 22, 58, colors.blue, upper);
    drawPivot(upper);

    let lower = Mat3.multiply(upper, Mat3.translation(0, 58));
    lower = Mat3.multiply(lower, Mat3.rotation(elbow));

    drawBox(-9, 0, 18, 52, colors.cyan, lower);
    drawBox(-12, 52, 24, 18, colors.orange, lower);
    drawPivot(lower);
}

// ========================================
// 11. DRAW LEG (LEFT AND RIGHT)
// ========================================

function drawLeg(torso, side, hipAngle, kneeAngle) {
    let upper = Mat3.multiply(
        torso,
        Mat3.translation(side * 25, 68)
    );

    upper = Mat3.multiply(upper, Mat3.rotation(hipAngle));

    drawBox(-13, 0, 26, 62, colors.armor, upper);
    drawPivot(upper);

    let lower = Mat3.multiply(upper, Mat3.translation(0, 62));
    lower = Mat3.multiply(lower, Mat3.rotation(kneeAngle));

    drawBox(-11, 0, 22, 58, colors.blue, lower);

    // Preserve the original foot position for each leg
    drawBox(side === 1 ? -11 : -25, 58, 36, 16, colors.orange, lower);

    drawPivot(lower);
}

// ========================================
// 12. RENDER ROBOT
// ========================================

function render() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(resolutionLocation, canvas.width, canvas.height);

    drawGrid();

    // Root / Body
    let torso = Mat3.translation(
        canvas.width / 2 + state.tx,
        canvas.height / 2 - 20 + state.ty
    );

    torso = Mat3.multiply(torso, Mat3.rotation(state.torsoAngle));
    torso = Mat3.multiply(torso, Mat3.scaling(state.scale, state.scale));

    updateMatrixDisplay(torso);

    drawBox(-50, -65, 100, 130, colors.armor, torso);
    drawBox(-28, -35, 56, 36, colors.black, torso);

    drawCircle(
        Mat3.multiply(torso, Mat3.translation(0, -17)),
        10,
        colors.cyan
    );

    drawBox(-42, 42, 84, 18, colors.orange, torso);
    drawPivot(torso);

    // Head
    let head = Mat3.multiply(torso, Mat3.translation(0, -70));
    head = Mat3.multiply(head, Mat3.rotation(state.headAngle));

    drawBox(-36, -58, 72, 52, colors.armor, head);
    drawBox(-26, -45, 52, 24, colors.black, head);
    drawBox(-18, -37, 12, 8, colors.cyan, head);
    drawBox(6, -37, 12, 8, colors.cyan, head);
    drawPivot(head);

    // Arms
    drawArm(torso, 1, state.lShoulder, state.lElbow);
    drawArm(torso, -1, state.rShoulder, state.rElbow);

    // Legs
    drawLeg(torso, 1, state.lHip, state.lKnee);
    drawLeg(torso, -1, state.rHip, state.rKnee);
}

// ========================================
// 13. CONTROLS
// ========================================

const controls = [
    "tx", "ty", "torsoAngle", "scale", "headAngle",
    "lShoulder", "lElbow", "rShoulder", "rElbow",
    "lHip", "lKnee", "rHip", "rKnee"
];

const btnWave = document.getElementById("btnWave");
const btnWalk = document.getElementById("btnWalk");
const btnJump = document.getElementById("btnJump");
const btnReset = document.getElementById("btnReset");

function stopAnim() {
    currentAnim = null;

    [btnWave, btnWalk, btnJump].forEach(btn => {
        if (btn) btn.classList.remove("active");
    });
}

function updateUI() {
    controls.forEach(id => {
        const input = document.getElementById(id);
        const span = document.getElementById("val-" + id);

        if (!input || !span) return;

        input.value = state[id];

        span.textContent =
            Number(state[id]).toFixed(id === "scale" ? 1 : 0) +
            (id.includes("Angle") || id.includes("Shoulder") ||
             id.includes("Elbow") || id.includes("Hip") ||
             id.includes("Knee") ? "°" : "");
    });
}

// ========================================
// 14. SLIDER EVENTS
// ========================================

controls.forEach(id => {
    const input = document.getElementById(id);

    if (input) {
        input.addEventListener("input", e => {
            stopAnim();
            state[id] = parseFloat(e.target.value);
            updateUI();
            render();
        });
    }
});

// ========================================
// 15. ANIMATION BUTTONS
// ========================================

function toggleAnim(name, button) {
    if (currentAnim === name) {
        stopAnim();
    } else {
        stopAnim();
        currentAnim = name;
        time = 0;
        if (button) button.classList.add("active");
    }
}

if (btnWave)
    btnWave.addEventListener("click", () => toggleAnim("wave", btnWave));

if (btnWalk)
    btnWalk.addEventListener("click", () => toggleAnim("walk", btnWalk));

if (btnJump)
    btnJump.addEventListener("click", () => toggleAnim("jump", btnJump));

// ========================================
// 16. RESET
// ========================================

if (btnReset) {
    btnReset.addEventListener("click", () => {
        stopAnim();
        state = { ...initialState };
        time = 0;
        updateUI();
        render();
    });
}

// ========================================
// 17. ANIMATION LOOP
// ========================================

function loop() {
    if (currentAnim) {
        time += 0.06;

        if (currentAnim === "wave") {
            state.lShoulder = -115;
            state.lElbow = -45 + Math.sin(time * 2.5) * 35;
            state.headAngle = Math.sin(time) * 12;
        }

        else if (currentAnim === "walk") {
            const s = Math.sin(time);

            state.lHip = s * 30;
            state.rHip = -s * 30;

            state.lKnee = Math.max(0, -s * 40);
            state.rKnee = Math.max(0, s * 40);

            state.lShoulder = -s * 25;
            state.rShoulder = s * 25;

            state.ty = Math.abs(Math.cos(time)) * -8;
        }

        else if (currentAnim === "jump") {
            const j = Math.abs(Math.sin(time * 1.5));

            state.ty = -j * 65;
            state.lShoulder = -j * 80;
            state.rShoulder = j * 80;

            state.lKnee = (1 - j) * 25;
            state.rKnee = (1 - j) * 25;
        }

        updateUI();
        render();
    }

    requestAnimationFrame(loop);
}

// ========================================
// 18. START PROJECT
// ========================================

updateUI();
render();
requestAnimationFrame(loop);
