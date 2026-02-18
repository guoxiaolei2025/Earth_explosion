/**
 * 控制面板类
 * 处理UI控件事件与场景参数的联动
 */
export class Controls {
    constructor(app) {
        this.app = app;
        this.elements = {};

        this.initElements();
        this.bindEvents();
    }

    /**
     * 初始化DOM元素引用
     */
    initElements() {
        this.elements = {
            particleCount: document.getElementById('particle-count'),
            particleCountValue: document.getElementById('particle-count-value'),
            explodeForce: document.getElementById('explode-force'),
            explodeForceValue: document.getElementById('explode-force-value'),
            rotationSpeed: document.getElementById('rotation-speed'),
            rotationSpeedValue: document.getElementById('rotation-speed-value'),
            resetBtn: document.getElementById('reset-btn'),
            toggleRotationBtn: document.getElementById('toggle-rotation-btn'),
            volcanoBtn: document.getElementById('volcano-btn')
        };
    }
    
    /**
     * 绑定事件监听
     */
    bindEvents() {
        const { elements } = this;

        // 粒子数量滑块
        if (elements.particleCount) {
            elements.particleCount.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                if (elements.particleCountValue) {
                    elements.particleCountValue.textContent = value;
                }
            });

            elements.particleCount.addEventListener('change', (e) => {
                const value = parseInt(e.target.value);
                this.app.updateParticleCount(value);
            });
        }

        // 爆炸强度滑块
        if (elements.explodeForce) {
            elements.explodeForce.addEventListener('input', (e) => {
                const value = parseInt(e.target.value);
                if (elements.explodeForceValue) {
                    elements.explodeForceValue.textContent = value;
                }
                this.app.config.explodeForce = value;
            });
        }

        // 旋转速度滑块
        if (elements.rotationSpeed) {
            elements.rotationSpeed.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                if (elements.rotationSpeedValue) {
                    elements.rotationSpeedValue.textContent = value.toFixed(3);
                }
                this.app.config.rotationSpeed = value;
            });
        }

        // 重置按钮
        if (elements.resetBtn) {
            elements.resetBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.app.reset();
                this.resetUIValues();
            });
        }

        // 暂停/继续旋转按钮
        if (elements.toggleRotationBtn) {
            elements.toggleRotationBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.app.config.isRotating = !this.app.config.isRotating;
                const isRotating = this.app.config.isRotating;
                elements.toggleRotationBtn.textContent = isRotating ? '暂停旋转' : '继续旋转';
                elements.toggleRotationBtn.classList.toggle('btn-rotation-playing', isRotating);
                elements.toggleRotationBtn.classList.toggle('btn-rotation-paused', !isRotating);
            });
        }

        // 火山喷发按钮
        if (elements.volcanoBtn) {
            elements.volcanoBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (this.app.volcano) {
                    const isActive = this.app.volcano.toggle();
                    this.app.config.volcanoActive = isActive;
                    elements.volcanoBtn.textContent = isActive ? '停止喷发' : '火山喷发';
                    elements.volcanoBtn.classList.toggle('btn-volcano-playing', isActive);
                    elements.volcanoBtn.classList.toggle('btn-volcano-stopped', !isActive);
                }
            });
        }
    }

    /**
     * 重置UI数值到默认值
     */
    resetUIValues() {
        const { elements } = this;

        // 重置配置
        this.app.config.particleCount = 5000;
        this.app.config.explodeForce = 150;
        this.app.config.rotationSpeed = 0.002;
        this.app.config.isRotating = true;

        // 重置滑块和显示值
        if (elements.particleCount) elements.particleCount.value = 5000;
        if (elements.particleCountValue) elements.particleCountValue.textContent = '5000';
        if (elements.explodeForce) elements.explodeForce.value = 150;
        if (elements.explodeForceValue) elements.explodeForceValue.textContent = '150';
        if (elements.rotationSpeed) elements.rotationSpeed.value = 0.002;
        if (elements.rotationSpeedValue) elements.rotationSpeedValue.textContent = '0.002';
        if (elements.toggleRotationBtn) {
            elements.toggleRotationBtn.textContent = '暂停旋转';
            elements.toggleRotationBtn.classList.add('btn-rotation-playing');
            elements.toggleRotationBtn.classList.remove('btn-rotation-paused');
        }
        if (elements.volcanoBtn) {
            elements.volcanoBtn.textContent = '火山喷发';
            elements.volcanoBtn.classList.add('btn-volcano-stopped');
            elements.volcanoBtn.classList.remove('btn-volcano-playing');
        }
    }
}
