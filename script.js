const canvas = document.getElementById('robotCanvas');
const ctx = canvas.getContext('2d');

// 1. مصفوفات التحويل الهندسي (3x3 Transformation Matrices)
const Mat3 = {
    identity: function() { return new Array(1, 0, 0, 0, 1, 0, 0, 0, 1); },
    translation: (tx, ty) => [1, 0, tx, 0, 1, ty, 0, 0, 1],
    rotation: (deg) => {
        const rad = (deg * Math.PI) / 180;
        const c = Math.cos(rad);
        const s = Math.sin(rad);
        return [c, -s, 0, s, c, 0, 0, 0, 1];
    },
    scaling: (sx, sy) => [sx, 0, 0, 0, sy, 0, 0, 0, 1],
    multiply: (a, b) => [
        a[0]*b[0] + a[1]*b[3] + a[2]*b[6], a[0]*b[1] + a[1]*b[4] + a[2]*b[7], a[0]*b[2] + a[1]*b[5] + a[2]*b[8],
        a[3]*b[0] + a[4]*b[3] + a[5]*b[6], a[3]*b[1] + a[4]*b[4] + a[5]*b[7], a[3]*b[2] + a[4]*b[5] + a[5]*b[8],
        a[6]*b[0] + a[7]*b[3] + a[8]*b[6], a[6]*b[1] + a[7]*b[4] + a[8]*b[7], a[6]*b[2] + a[7]*b[5] + a[8]*b[8]
    ]
};

function setMatrix(m) {
    ctx.setTransform(m[0], m[3], m[1], m[4], m[2], m[5]);
}

function updateMatrixDisplay(m) {
    document.getElementById('m0').textContent = m[0].toFixed(2);
    document.getElementById('m1').textContent = m[1].toFixed(2);
    document.getElementById('m2').textContent = m[2].toFixed(1);
    document.getElementById('m3').textContent = m[3].toFixed(2);
    document.getElementById('m4').textContent = m[4].toFixed(2);
    document.getElementById('m5').textContent = m[5].toFixed(1);
}

// 2. حالة الروبوت
const initialState = {
    tx: 0, ty: 0, torsoAngle: 0, scale: 1, headAngle: 0,
    lShoulder: 0, lElbow: 0, rShoulder: 0, rElbow: 0,
    lHip: 0, lKnee: 0, rHip: 0, rKnee: 0
};
let state = { ...initialState };
let currentAnim = null;
let time = 0;

// 3. دوال الرسم
function drawGrid() {
    setMatrix(Mat3.identity());
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += 25) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 25) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(canvas.width / 2, 0); ctx.lineTo(canvas.width / 2, canvas.height);
    ctx.moveTo(0, canvas.height / 2); ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
}

function drawBox(x, y, w, h, fill) {
    ctx.fillStyle = fill;
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
}

function drawPivot() {
    ctx.fillStyle = '#ea580c';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

// 4. رسم الروبوت بالهيكل الهرمي (Hierarchy)
function render() {
    drawGrid();

    // الجذع (Root)
    const rootX = canvas.width / 2 + state.tx;
    const rootY = canvas.height / 2 - 20 + state.ty;
    let mTorso = Mat3.translation(rootX, rootY);
    mTorso = Mat3.multiply(mTorso, Mat3.rotation(state.torsoAngle));
    mTorso = Mat3.multiply(mTorso, Mat3.scaling(state.scale, state.scale));

    updateMatrixDisplay(mTorso);
    setMatrix(mTorso);
    drawBox(-50, -65, 100, 130, '#334155');
    drawBox(-28, -35, 56, 36, '#0f172a');
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath(); ctx.arc(0, -17, 10, 0, Math.PI * 2); ctx.fill();
    drawBox(-42, 42, 84, 18, '#ea580c');
    drawPivot();

    // الرأس (Head)
    let mHead = Mat3.multiply(mTorso, Mat3.translation(0, -70));
    mHead = Mat3.multiply(mHead, Mat3.rotation(state.headAngle));
    setMatrix(mHead);
    drawBox(-36, -58, 72, 52, '#475569');
    drawBox(-26, -45, 52, 24, '#0f172a');
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-18, -37, 12, 8);
    ctx.fillRect(6, -37, 12, 8);
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-20, -58); ctx.lineTo(-24, -75);
    ctx.moveTo(20, -58); ctx.lineTo(24, -75);
    ctx.stroke();
    drawPivot();

    // الذراع اليسرى
    let mLShoulder = Mat3.multiply(mTorso, Mat3.translation(58, -48));
    mLShoulder = Mat3.multiply(mLShoulder, Mat3.rotation(state.lShoulder));
    setMatrix(mLShoulder);
    drawBox(-11, 0, 22, 58, '#0284c7');
    drawPivot();

    let mLElbow = Mat3.multiply(mLShoulder, Mat3.translation(0, 58));
    mLElbow = Mat3.multiply(mLElbow, Mat3.rotation(state.lElbow));
    setMatrix(mLElbow);
    drawBox(-9, 0, 18, 52, '#38bdf8');
    drawBox(-12, 52, 24, 18, '#ea580c');
    drawPivot();

    // الذراع اليمنى
    let mRShoulder = Mat3.multiply(mTorso, Mat3.translation(-58, -48));
    mRShoulder = Mat3.multiply(mRShoulder, Mat3.rotation(state.rShoulder));
    setMatrix(mRShoulder);
    drawBox(-11, 0, 22, 58, '#0284c7');
    drawPivot();

    let mRElbow = Mat3.multiply(mRShoulder, Mat3.translation(0, 58));
    mRElbow = Mat3.multiply(mRElbow, Mat3.rotation(state.rElbow));
    setMatrix(mRElbow);
    drawBox(-9, 0, 18, 52, '#38bdf8');
    drawBox(-12, 52, 24, 18, '#ea580c');
    drawPivot();

    // الرجل اليسرى
    let mLHip = Mat3.multiply(mTorso, Mat3.translation(25, 68));
    mLHip = Mat3.multiply(mLHip, Mat3.rotation(state.lHip));
    setMatrix(mLHip);
    drawBox(-13, 0, 26, 62, '#334155');
    drawPivot();

    let mLKnee = Mat3.multiply(mLHip, Mat3.translation(0, 62));
    mLKnee = Mat3.multiply(mLKnee, Mat3.rotation(state.lKnee));
    setMatrix(mLKnee);
    drawBox(-11, 0, 22, 58, '#0284c7');
    drawBox(-11, 58, 36, 16, '#ea580c');
    drawPivot();

    // الرجل اليمنى
    let mRHip = Mat3.multiply(mTorso, Mat3.translation(-25, 68));
    mRHip = Mat3.multiply(mRHip, Mat3.rotation(state.rHip));
    setMatrix(mRHip);
    drawBox(-13, 0, 26, 62, '#334155');
    drawPivot();

    let mRKnee = Mat3.multiply(mRHip, Mat3.translation(0, 62));
    mRKnee = Mat3.multiply(mRKnee, Mat3.rotation(state.rKnee));
    setMatrix(mRKnee);
    drawBox(-11, 0, 22, 58, '#0284c7');
    drawBox(-25, 58, 36, 16, '#ea580c');
    drawPivot();
}

// 5. ربط عناصر التحكم
const controls = [
    { id: 'tx', span: 'val-tx', unit: '' },
    { id: 'ty', span: 'val-ty', unit: '' },
    { id: 'torsoAngle', span: 'val-torsoAngle', unit: '°' },
    { id: 'scale', span: 'val-scale', unit: '' },
    { id: 'headAngle', span: 'val-headAngle', unit: '°' },
    { id: 'lShoulder', span: 'val-lShoulder', unit: '°' },
    { id: 'lElbow', span: 'val-lElbow', unit: '°' },
    { id: 'rShoulder', span: 'val-rShoulder', unit: '°' },
    { id: 'rElbow', span: 'val-rElbow', unit: '°' },
    { id: 'lHip', span: 'val-lHip', unit: '°' },
    { id: 'lKnee', span: 'val-lKnee', unit: '°' },
    { id: 'rHip', span: 'val-rHip', unit: '°' },
    { id: 'rKnee', span: 'val-rKnee', unit: '°' }
];

const btnWave = document.getElementById('btnWave');
const btnWalk = document.getElementById('btnWalk');
const btnJump = document.getElementById('btnJump');
const btnReset = document.getElementById('btnReset');

function stopAnim() {
    currentAnim = null;
    [btnWave, btnWalk, btnJump].forEach(b => b.classList.remove('active'));
}

function updateUI() {
    controls.forEach(c => {
        document.getElementById(c.id).value = state[c.id];
        document.getElementById(c.span).textContent = Number(state[c.id]).toFixed(c.id === 'scale' ? 1 : 0) + c.unit;
    });
}

controls.forEach(c => {
    document.getElementById(c.id).addEventListener('input', (e) => {
        stopAnim();
        state[c.id] = parseFloat(e.target.value);
        updateUI();
        render();
    });
});

function toggleAnim(name, btn) {
    if (currentAnim === name) {
        stopAnim();
    } else {
        stopAnim();
        currentAnim = name;
        btn.classList.add('active');
    }
}

btnWave.addEventListener('click', () => toggleAnim('wave', btnWave));
btnWalk.addEventListener('click', () => toggleAnim('walk', btnWalk));
btnJump.addEventListener('click', () => toggleAnim('jump', btnJump));

btnReset.addEventListener('click', () => {
    stopAnim();
    state = { ...initialState };
    updateUI();
    render();
});

function loop() {
    if (currentAnim) {
        time += 0.06;
        if (currentAnim === 'wave') {
            state.lShoulder = -115;
            state.lElbow = -45 + Math.sin(time * 2.5) * 35;
            state.headAngle = Math.sin(time) * 12;
        } else if (currentAnim === 'walk') {
            const s = Math.sin(time);
            state.lHip = s * 30;
            state.rHip = -s * 30;
            state.lKnee = Math.max(0, -s * 40);
            state.rKnee = Math.max(0, s * 40);
            state.lShoulder = -s * 25;
            state.rShoulder = s * 25;
            state.ty = Math.abs(Math.cos(time)) * -8;
        } else if (currentAnim === 'jump') {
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

updateUI();
render();
loop();