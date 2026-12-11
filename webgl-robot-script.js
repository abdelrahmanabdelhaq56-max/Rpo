const canvas = document.getElementById("robotCanvas");
const gl = canvas.getContext("webgl", { antialias: true });

if (!gl) {
    alert("WebGL is not supported in this browser.");
    throw new Error("WebGL unavailable");
}

// ========================================
// 1. VERTEX SHADER
// ========================================

const vertexShaderSource = `
attribute vec2 a_position;

uniform mat3 u_matrix;
uniform vec2 u_resolution;

void main() {
    vec3 position = u_matrix * vec3(a_position, 1.0);

    vec2 clipSpace = vec2(
        (position.x / u_resolution.x) * 2.0 - 1.0,
        1.0 - (position.y / u_resolution.y) * 2.0
    );

    gl_Position = vec4(clipSpace, 0.0, 1.0);
}
`;

// ========================================
// 2. FRAGMENT SHADER
// ========================================

const fragmentShaderSource = `
precision mediump float;

uniform vec4 u_color;

void main() {
    gl_FragColor = u_color;
}
`;

// ========================================
// 3. CREATE SHADER
// ========================================

function createShader(gl, type, source) {
    const shader = gl.createShader(type);

    gl.shaderSource(shader, source);
    gl.compileShader(shader);

    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        const error = gl.getShaderInfoLog(shader);
        console.error(error);
        gl.deleteShader(shader);
        throw new Error(error);
    }

    return shader;
}

const vertexShader = createShader(
    gl,
    gl.VERTEX_SHADER,
    vertexShaderSource
);

const fragmentShader = createShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentShaderSource
);

// ========================================
// 4. CREATE WEBGL PROGRAM
// ========================================

const program = gl.createProgram();

gl.attachShader(program, vertexShader);
gl.attachShader(program, fragmentShader);

gl.linkProgram(program);

if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
}

gl.useProgram(program);

const positionLocation = gl.getAttribLocation(
    program,
    "a_position"
);

const matrixLocation = gl.getUniformLocation(
    program,
    "u_matrix"
);

const resolutionLocation = gl.getUniformLocation(
    program,
    "u_resolution"
);

const colorLocation = gl.getUniformLocation(
    program,
    "u_color"
);

const buffer = gl.createBuffer();

gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

gl.enableVertexAttribArray(positionLocation);

gl.vertexAttribPointer(
    positionLocation,
    2,
    gl.FLOAT,
    false,
    0,
    0
);

// ========================================
// 5. TRANSFORMATION MATRICES 3x3
// ========================================

const Mat3 = {

    identity: function() {
        return [
            1, 0, 0,
            0, 1, 0,
            0, 0, 1
        ];
    },

    translation: (tx, ty) => [
        1, 0, tx,
        0, 1, ty,
        0, 0, 1
    ],

    rotation: (deg) => {
        const rad = deg * Math.PI / 180;

        const c = Math.cos(rad);
        const s = Math.sin(rad);

        return [
            c, -s, 0,
            s, c, 0,
            0, 0, 1
        ];
    },

    scaling: (sx, sy) => [
        sx, 0, 0,
        0, sy, 0,
        0, 0, 1
    ],

    multiply: (a, b) => [
        a[0]*b[0] + a[1]*b[3] + a[2]*b[6],
        a[0]*b[1] + a[1]*b[4] + a[2]*b[7],
        a[0]*b[2] + a[1]*b[5] + a[2]*b[8],

        a[3]*b[0] + a[4]*b[3] + a[5]*b[6],
        a[3]*b[1] + a[4]*b[4] + a[5]*b[7],
        a[3]*b[2] + a[4]*b[5] + a[5]*b[8],

        a[6]*b[0] + a[7]*b[3] + a[8]*b[6],
        a[6]*b[1] + a[7]*b[4] + a[8]*b[7],
        a[6]*b[2] + a[7]*b[5] + a[8]*b[8]
    ]
};

// ========================================
// 6. SEND MATRIX TO SHADER
// ========================================

function setMatrix(m) {

    const matrix = new Float32Array([
        m[0], m[3], m[6],
        m[1], m[4], m[7],
        m[2], m[5], m[8]
    ]);

    gl.uniformMatrix3fv(
        matrixLocation,
        false,
        matrix
    );
}

// ========================================
// 7. DRAWING FUNCTIONS
// ========================================

function setColor(color) {

    gl.uniform4fv(colorLocation, color);
}

const colors = {
    dark: [0.20, 0.27, 0.36, 1],
    armor: [0.28, 0.36, 0.46, 1],
    blue: [0.01, 0.52, 0.78, 1],
    cyan: [0.22, 0.74, 0.95, 1],
    orange: [0.92, 0.34, 0.05, 1],
    black: [0.04, 0.08, 0.14, 1],
    white: [1, 1, 1, 1],
    grid: [0.88, 0.91, 0.94, 1],
    axis: [0.79, 0.83, 0.88, 1]
};

function drawShape(vertices, matrix, color, mode) {

    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);

    gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array(vertices),
        gl.DYNAMIC_DRAW
    );

    setMatrix(matrix);
    setColor(color);

    gl.drawArrays(
        mode,
        0,
        vertices.length / 2
    );
}

function drawBox(x, y, w, h, color, matrix) {

    const vertices = [
        x, y,
        x+w, y,
        x+w, y+h,
        x, y+h
    ];

    drawShape(
        vertices,
        matrix,
        color,
        gl.TRIANGLE_FAN
    );

    drawShape(
        vertices,
        matrix,
        colors.dark,
        gl.LINE_LOOP
    );
}

function drawCircle(matrix, radius, color) {

    const vertices = [0, 0];

    for (let i = 0; i <= 32; i++) {

        const angle = (i / 32) * Math.PI * 2;

        vertices.push(
            Math.cos(angle) * radius,
            Math.sin(angle) * radius
        );
    }

    drawShape(
        vertices,
        matrix,
        color,
        gl.TRIANGLE_FAN
    );

    drawShape(
        vertices,
        matrix,
        colors.white,
        gl.LINE_LOOP
    );
}

function drawPivot(matrix) {
    drawCircle(matrix, 6, colors.orange);
}

// ========================================
// 8. DRAW GRID
// ========================================

function drawGrid() {

    const vertices = [];

    for (let x = 0; x <= canvas.width; x += 25) {
        vertices.push(x, 0, x, canvas.height);
    }

    for (let y = 0; y <= canvas.height; y += 25) {
        vertices.push(0, y, canvas.width, y);
    }

    drawShape(
        vertices,
        Mat3.identity(),
        colors.grid,
        gl.LINES
    );

    const axis = [
        canvas.width / 2, 0,
        canvas.width / 2, canvas.height,

        0, canvas.height / 2,
        canvas.width, canvas.height / 2
    ];

    drawShape(
        axis,
        Mat3.identity(),
        colors.axis,
        gl.LINES
    );
}

// ========================================
// 9. ROBOT STATE
// ========================================

const initialState = {
    tx: 0,
    ty: 0,
    torsoAngle: 0,
    scale: 1,
    headAngle: 0,

    lShoulder: 0,
    lElbow: 0,

    rShoulder: 0,
    rElbow: 0,

    lHip: 0,
    lKnee: 0,

    rHip: 0,
    rKnee: 0
};

let state = { ...initialState };

let currentAnim = null;
let time = 0;

// ========================================
// 10. MATRIX DISPLAY
// ========================================

function updateMatrixDisplay(m) {

    for (let i = 0; i < 9; i++) {

        const element = document.getElementById("m" + i);

        if (element) {
            element.textContent =
                i === 2 || i === 5
                ? m[i].toFixed(1)
                : m[i].toFixed(2);
        }
    }
}

// ========================================
// 11. RENDER ROBOT
// ========================================

function render() {

    gl.viewport(
        0,
        0,
        canvas.width,
        canvas.height
    );

    gl.clearColor(1, 1, 1, 1);

    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform2f(
        resolutionLocation,
        canvas.width,
        canvas.height
    );

    drawGrid();

    // ROOT / TORSO

    const rootX = canvas.width / 2 + state.tx;
    const rootY = canvas.height / 2 - 20 + state.ty;

    let mTorso = Mat3.translation(rootX, rootY);

    mTorso = Mat3.multiply(
        mTorso,
        Mat3.rotation(state.torsoAngle)
    );

    mTorso = Mat3.multiply(
        mTorso,
        Mat3.scaling(state.scale, state.scale)
    );

    updateMatrixDisplay(mTorso);

    drawBox(-50, -65, 100, 130, colors.armor, mTorso);

    drawBox(-28, -35, 56, 36, colors.black, mTorso);

    drawCircle(
        Mat3.multiply(mTorso, Mat3.translation(0, -17)),
        10,
        colors.cyan
    );

    drawBox(-42, 42, 84, 18, colors.orange, mTorso);

    drawPivot(mTorso);

    // HEAD

    let mHead = Mat3.multiply(
        mTorso,
        Mat3.translation(0, -70)
    );

    mHead = Mat3.multiply(
        mHead,
        Mat3.rotation(state.headAngle)
    );

    drawBox(-36, -58, 72, 52, colors.armor, mHead);

    drawBox(-26, -45, 52, 24, colors.black, mHead);

    drawBox(-18, -37, 12, 8, colors.cyan, mHead);

    drawBox(6, -37, 12, 8, colors.cyan, mHead);

    drawPivot(mHead);

    // LEFT ARM

    let mLS = Mat3.multiply(
        mTorso,
        Mat3.translation(58, -48)
    );

    mLS = Mat3.multiply(
        mLS,
        Mat3.rotation(state.lShoulder)
    );

    drawBox(-11, 0, 22, 58, colors.blue, mLS);

    drawPivot(mLS);

    let mLE = Mat3.multiply(
        mLS,
        Mat3.translation(0, 58)
    );

    mLE = Mat3.multiply(
        mLE,
        Mat3.rotation(state.lElbow)
    );

    drawBox(-9, 0, 18, 52, colors.cyan, mLE);

    drawBox(-12, 52, 24, 18, colors.orange, mLE);

    drawPivot(mLE);

    // RIGHT ARM

    let mRS = Mat3.multiply(
        mTorso,
        Mat3.translation(-58, -48)
    );

    mRS = Mat3.multiply(
        mRS,
        Mat3.rotation(state.rShoulder)
    );

    drawBox(-11, 0, 22, 58, colors.blue, mRS);

    drawPivot(mRS);

    let mRE = Mat3.multiply(
        mRS,
        Mat3.translation(0, 58)
    );

    mRE = Mat3.multiply(
        mRE,
        Mat3.rotation(state.rElbow)
    );

    drawBox(-9, 0, 18, 52, colors.cyan, mRE);

    drawBox(-12, 52, 24, 18, colors.orange, mRE);

    drawPivot(mRE);

    // LEFT LEG

    let mLH = Mat3.multiply(
        mTorso,
        Mat3.translation(25, 68)
    );

    mLH = Mat3.multiply(
        mLH,
        Mat3.rotation(state.lHip)
    );

    drawBox(-13, 0, 26, 62, colors.armor, mLH);

    drawPivot(mLH);

    let mLK = Mat3.multiply(
        mLH,
        Mat3.translation(0, 62)
    );

    mLK = Mat3.multiply(
        mLK,
        Mat3.rotation(state.lKnee)
    );

    drawBox(-11, 0, 22, 58, colors.blue, mLK);

    drawBox(-11, 58, 36, 16, colors.orange, mLK);

    drawPivot(mLK);

    // RIGHT LEG

    let mRH = Mat3.multiply(
        mTorso,
        Mat3.translation(-25, 68)
    );

    mRH = Mat3.multiply(
        mRH,
        Mat3.rotation(state.rHip)
    );

    drawBox(-13, 0, 26, 62, colors.armor, mRH);

    drawPivot(mRH);

    let mRK = Mat3.multiply(
        mRH,
        Mat3.translation(0, 62)
    );

    mRK = Mat3.multiply(
        mRK,
        Mat3.rotation(state.rKnee)
    );

    drawBox(-11, 0, 22, 58, colors.blue, mRK);

    drawBox(-25, 58, 36, 16, colors.orange, mRK);

    drawPivot(mRK);
}

// ========================================
// 12. CONTROLS
// ========================================

const controls = [
    { id: "tx", span: "val-tx", unit: "" },
    { id: "ty", span: "val-ty", unit: "" },

    { id: "torsoAngle", span: "val-torsoAngle", unit: "°" },
    { id: "scale", span: "val-scale", unit: "" },

    { id: "headAngle", span: "val-headAngle", unit: "°" },

    { id: "lShoulder", span: "val-lShoulder", unit: "°" },
    { id: "lElbow", span: "val-lElbow", unit: "°" },

    { id: "rShoulder", span: "val-rShoulder", unit: "°" },
    { id: "rElbow", span: "val-rElbow", unit: "°" },

    { id: "lHip", span: "val-lHip", unit: "°" },
    { id: "lKnee", span: "val-lKnee", unit: "°" },

    { id: "rHip", span: "val-rHip", unit: "°" },
    { id: "rKnee", span: "val-rKnee", unit: "°" }
];

const btnWave = document.getElementById("btnWave");
const btnWalk = document.getElementById("btnWalk");
const btnJump = document.getElementById("btnJump");
const btnReset = document.getElementById("btnReset");

function stopAnim() {

    currentAnim = null;

    [btnWave, btnWalk, btnJump].forEach(btn => {
        btn.classList.remove("active");
    });
}

function updateUI() {

    controls.forEach(c => {

        const input = document.getElementById(c.id);
        const span = document.getElementById(c.span);

        if (!input || !span) return;

        input.value = state[c.id];

        span.textContent =
            Number(state[c.id]).toFixed(
                c.id === "scale" ? 1 : 0
            ) + c.unit;
    });
}

// ========================================
// 13. SLIDER EVENTS
// ========================================

controls.forEach(c => {

    document.getElementById(c.id).addEventListener("input", e => {

        stopAnim();

        state[c.id] = parseFloat(e.target.value);

        updateUI();
        render();
    });
});

// ========================================
// 14. ANIMATION BUTTONS
// ========================================

function toggleAnim(name, btn) {

    if (currentAnim === name) {

        stopAnim();

    } else {

        stopAnim();

        currentAnim = name;

        btn.classList.add("active");
    }
}

btnWave.addEventListener("click", () => {
    toggleAnim("wave", btnWave);
});

btnWalk.addEventListener("click", () => {
    toggleAnim("walk", btnWalk);
});

btnJump.addEventListener("click", () => {
    toggleAnim("jump", btnJump);
});

// ========================================
// 15. RESET
// ========================================

btnReset.addEventListener("click", () => {

    stopAnim();

    state = { ...initialState };

    time = 0;

    updateUI();
    render();
});

// ========================================
// 16. ANIMATION LOOP
// ========================================

function loop() {

    if (currentAnim) {

        time += 0.06;

        if (currentAnim === "wave") {

            state.lShoulder = -115;

            state.lElbow =
                -45 + Math.sin(time * 2.5) * 35;

            state.headAngle =
                Math.sin(time) * 12;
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
// 17. START PROJECT
// ========================================

updateUI();

render();

loop();