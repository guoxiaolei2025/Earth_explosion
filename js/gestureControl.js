/**
 * 手势控制类
 * 使用 MediaPipe Hands 实现摄像头手势识别
 */
export class GestureControl {
    constructor(app) {
        this.app = app;
        
        // 摄像头相关
        this.videoElement = document.getElementById('camera-video');
        this.canvasElement = document.getElementById('camera-canvas');
        this.canvasCtx = this.canvasElement.getContext('2d');
        this.statusElement = document.getElementById('camera-status');
        this.toggleButton = document.getElementById('toggle-camera-btn');
        
        // 手势状态
        this.isEnabled = false;
        this.hands = null;
        this.camera = null;
        
        // 手势识别参数
        this.lastGesture = null;
        this.gestureStartTime = 0;
        this.gestureHoldTime = 300; // 手势保持时间阈值
        this.lastHandPosition = null;
        this.smoothingFactor = 0.3;
        
        // 握拳自动重置参数
        this.lastFistMoveTime = 0;
        this.fistAutoResetTimeout = 3000; // 3秒未移动自动重置
        this.fistAutoResetTimer = null;
        this.initialEarthPosition = null;
        
        // 手势提示
        this.gestureHint = null;
        
        this.init();
    }
    
    init() {
        // 初始化按钮事件
        if (this.toggleButton) {
            this.toggleButton.addEventListener('click', () => this.toggle());
        }
        
        // 保留鼠标/触摸事件作为备用
        this.initPointerEvents();
        
        // 创建手势提示
        this.createGestureHint();
    }
    
    /**
     * 初始化指针事件（鼠标/触摸备用）
     */
    initPointerEvents() {
        const container = this.app.renderer.domElement;
        
        // 滚轮事件（粒子收缩扩散）
        container.addEventListener('wheel', this.onWheel.bind(this), { passive: false });
    }
    
    /**
     * 切换摄像头手势识别
     */
    async toggle() {
        if (this.isEnabled) {
            this.stop();
        } else {
            await this.start();
        }
    }
    
    /**
     * 启动摄像头手势识别
     */
    async start() {
        try {
            // 初始化 MediaPipe Hands
            this.hands = new Hands({
                locateFile: (file) => {
                    return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
                }
            });
            
            this.hands.setOptions({
                maxNumHands: 1,
                modelComplexity: 1,
                minDetectionConfidence: 0.7,
                minTrackingConfidence: 0.5
            });
            
            this.hands.onResults(this.onResults.bind(this));
            
            // 初始化摄像头
            this.camera = new Camera(this.videoElement, {
                onFrame: async () => {
                    if (this.hands) {
                        await this.hands.send({ image: this.videoElement });
                    }
                },
                width: 320,
                height: 240
            });
            
            await this.camera.start();
            
            // 设置 canvas 尺寸
            this.canvasElement.width = 320;
            this.canvasElement.height = 240;
            
            this.isEnabled = true;
            this.updateStatus('手势识别: 已启动');
            this.toggleButton.textContent = '关闭手势识别';
            this.toggleButton.classList.add('active');
            
            console.log('摄像头手势识别已启动');
        } catch (error) {
            console.error('启动摄像头失败:', error);
            this.updateStatus('手势识别: 启动失败');
            alert('无法访问摄像头，请确保已授权摄像头权限');
        }
    }
    
    /**
     * 停止摄像头手势识别
     */
    stop() {
        if (this.camera) {
            this.camera.stop();
            this.camera = null;
        }
        
        if (this.hands) {
            this.hands.close();
            this.hands = null;
        }
        
        // 清空 canvas
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
        
        this.isEnabled = false;
        this.updateStatus('手势识别: 已关闭');
        this.toggleButton.textContent = '启用手势识别';
        this.toggleButton.classList.remove('active');
        
        console.log('摄像头手势识别已关闭');
    }
    
    /**
     * 处理 MediaPipe 结果
     */
    onResults(results) {
        // 清空 canvas
        this.canvasCtx.save();
        this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
        
        // 镜像翻转
        this.canvasCtx.translate(this.canvasElement.width, 0);
        this.canvasCtx.scale(-1, 1);
        this.canvasCtx.drawImage(results.image, 0, 0, this.canvasElement.width, this.canvasElement.height);
        
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
            const landmarks = results.multiHandLandmarks[0];
            
            // 绘制手部关键点
            this.drawHandLandmarks(landmarks);
            
            // 识别手势
            const gesture = this.recognizeGesture(landmarks);
            this.handleGesture(gesture, landmarks);
            
            // 更新状态显示
            this.updateStatus(`手势识别: ${this.getGestureName(gesture)}`);
        } else {
            this.updateStatus('手势识别: 未检测到手');
            this.lastHandPosition = null;
        }
        
        this.canvasCtx.restore();
    }
    
    /**
     * 绘制手部关键点
     */
    drawHandLandmarks(landmarks) {
        // 绘制连接线
        const connections = [
            [0, 1], [1, 2], [2, 3], [3, 4],     // 拇指
            [0, 5], [5, 6], [6, 7], [7, 8],     // 食指
            [0, 9], [9, 10], [10, 11], [11, 12], // 中指
            [0, 13], [13, 14], [14, 15], [15, 16], // 无名指
            [0, 17], [17, 18], [18, 19], [19, 20], // 小指
            [5, 9], [9, 13], [13, 17]           // 手掌
        ];
        
        this.canvasCtx.strokeStyle = '#00ff88';
        this.canvasCtx.lineWidth = 2;
        
        for (const [start, end] of connections) {
            const startPoint = landmarks[start];
            const endPoint = landmarks[end];
            
            this.canvasCtx.beginPath();
            this.canvasCtx.moveTo(startPoint.x * this.canvasElement.width, startPoint.y * this.canvasElement.height);
            this.canvasCtx.lineTo(endPoint.x * this.canvasElement.width, endPoint.y * this.canvasElement.height);
            this.canvasCtx.stroke();
        }
        
        // 绘制关键点
        this.canvasCtx.fillStyle = '#00ffff';
        for (const point of landmarks) {
            this.canvasCtx.beginPath();
            this.canvasCtx.arc(
                point.x * this.canvasElement.width,
                point.y * this.canvasElement.height,
                4, 0, 2 * Math.PI
            );
            this.canvasCtx.fill();
        }
    }
    
    /**
     * 识别手势
     */
    recognizeGesture(landmarks) {
        // 获取关键点
        const wrist = landmarks[0];
        const thumbTip = landmarks[4];
        const indexTip = landmarks[8];
        const middleTip = landmarks[12];
        const ringTip = landmarks[16];
        const pinkyTip = landmarks[20];
        
        const indexPIP = landmarks[6];
        const middlePIP = landmarks[10];
        const ringPIP = landmarks[14];
        const pinkyPIP = landmarks[18];
        
        // 计算手指是否伸展
        const isIndexExtended = indexTip.y < indexPIP.y;
        const isMiddleExtended = middleTip.y < middlePIP.y;
        const isRingExtended = ringTip.y < ringPIP.y;
        const isPinkyExtended = pinkyTip.y < pinkyPIP.y;
        
        const extendedCount = [isIndexExtended, isMiddleExtended, isRingExtended, isPinkyExtended].filter(Boolean).length;
        
        // 计算手掌中心位置
        const palmCenter = {
            x: (landmarks[0].x + landmarks[5].x + landmarks[17].x) / 3,
            y: (landmarks[0].y + landmarks[5].y + landmarks[17].y) / 3
        };
        
        // 检测V字型手势（仅食指和中指伸展）
        if (isIndexExtended && isMiddleExtended && !isRingExtended && !isPinkyExtended) {
            return { type: 'peace', palmCenter };
        }
        
        // 握拳（0-1 个手指伸展）
        if (extendedCount <= 1) {
            return { type: 'fist', palmCenter };
        }
        
        // 张开手掌（3-4 个手指伸展）
        if (extendedCount >= 3) {
            return { type: 'open', palmCenter };
        }
        
        return { type: 'unknown', palmCenter };
    }
    
    /**
     * 处理手势动作
     */
    handleGesture(gesture, landmarks) {
        const now = Date.now();
        const palmCenter = gesture.palmCenter;
        
        // 手势保持检测
        if (this.lastGesture && this.lastGesture.type === gesture.type) {
            if (now - this.gestureStartTime > this.gestureHoldTime) {
                // 手势已保持足够时间，执行动作
                this.executeGestureAction(gesture, palmCenter);
            }
        } else {
            // 新手势，重置计时
            this.lastGesture = gesture;
            this.gestureStartTime = now;
            
            // 手势变化时处理握拳计时器
            this.handleGestureChange(gesture);
        }
        
        // 握拳状态下，地球位置跟随手移动
        if (gesture.type === 'fist' && palmCenter && this.lastHandPosition) {
            // 注意：由于 canvas 被镜像翻转显示，但 landmarks 坐标是原始值
            // 所以 X 方向需要反转以匹配视觉感受
            const dx = (1 - palmCenter.x) - (1 - this.lastHandPosition.x);
            const dy = palmCenter.y - this.lastHandPosition.y;
            
            // 平滑处理，只有移动幅度够大才响应
            if (Math.abs(dx) > 0.005 || Math.abs(dy) > 0.005) {
                // 映射到手势移动方向：手右移 -> 地球右移，手上移 -> 地球上移
                const moveX = dx * 400; // 屏幕平移灵敏度
                const moveY = -dy * 300; // Y轴需要反转（屏幕坐标Y向下为正）
                
                this.app.earth.mesh.position.x += moveX;
                this.app.earth.mesh.position.y += moveY;
                
                // 更新最后移动时间，重置自动重置计时器
                this.lastFistMoveTime = now;
                this.resetFistAutoResetTimer();
            }
        }
        
        this.lastHandPosition = palmCenter;
    }
    
    /**
     * 处理手势变化
     */
    handleGestureChange(gesture) {
        // 清除之前的自动重置计时器
        if (this.fistAutoResetTimer) {
            clearTimeout(this.fistAutoResetTimer);
            this.fistAutoResetTimer = null;
        }
        
        // 如果进入握拳状态，启动自动重置计时器
        if (gesture.type === 'fist') {
            // 记录初始地球位置
            if (!this.initialEarthPosition) {
                this.initialEarthPosition = this.app.earth.mesh.position.clone();
            }
            this.lastFistMoveTime = Date.now();
            this.startFistAutoResetTimer();
        }
    }
    
    /**
     * 启动握拳自动重置计时器
     */
    startFistAutoResetTimer() {
        this.fistAutoResetTimer = setTimeout(() => {
            // 检查是否真的超过5秒未移动
            const elapsed = Date.now() - this.lastFistMoveTime;
            if (elapsed >= this.fistAutoResetTimeout) {
                this.resetEarthPosition();
            }
        }, this.fistAutoResetTimeout);
    }
    
    /**
     * 重置握拳自动重置计时器
     */
    resetFistAutoResetTimer() {
        if (this.fistAutoResetTimer) {
            clearTimeout(this.fistAutoResetTimer);
        }
        this.startFistAutoResetTimer();
    }
    
    /**
     * 重置地球位置到初始状态
     */
    resetEarthPosition() {
        if (this.initialEarthPosition) {
            // 平滑动画回到初始位置
            const startPos = this.app.earth.mesh.position.clone();
            const targetPos = this.initialEarthPosition.clone();
            const duration = 800;
            const startTime = Date.now();
            
            const animate = () => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const easeProgress = 1 - Math.pow(1 - progress, 3);
                
                this.app.earth.mesh.position.lerpVectors(startPos, targetPos, easeProgress);
                
                if (progress < 1) {
                    requestAnimationFrame(animate);
                }
            };
            
            animate();
        }
        
        this.fistAutoResetTimer = null;
    }
    
    /**
     * 执行手势动作
     */
    executeGestureAction(gesture, palmCenter) {
        switch (gesture.type) {
            case 'open':
                // 张开手掌 - 只触发爆炸，不复原
                if (!this.app.earth.isExploded && !this.app.earth.isAnimating) {
                    // 地球爆炸时自动停止火山喷发
                    this.stopVolcanoOnExplosion();
                    this.app.earth.explode(this.app.config.explodeForce);
                }
                break;
            case 'fist':
                // 握拳 - 粒子收缩（复原）
                if (this.app.earth.isExploded) {
                    this.app.earth.assemble();
                } else {
                    this.app.earth.pulseContract();
                }
                break;
            case 'peace':
                // V字型 - 触发火山
                if (this.app.volcano) {
                    this.app.volcano.toggle();
                }
                break;
        }
    }
    
    /**
     * 地球爆炸/扩散时自动停止火山喷发
     */
    stopVolcanoOnExplosion() {
        if (this.app.volcano) {
            this.app.volcano.stopAndClear();
            this.app.config.volcanoActive = false;
            // 更新UI按钮状态
            const volcanoBtn = document.getElementById('volcano-btn');
            if (volcanoBtn) {
                volcanoBtn.textContent = '火山喷发';
                volcanoBtn.classList.remove('btn-volcano-active');
                volcanoBtn.classList.add('btn-volcano-stopped');
            }
        }
    }
    
    /**
     * 获取手势名称
     */
    getGestureName(gesture) {
        const names = {
            'open': '张开手掌 - 爆炸',
            'fist': '握拳 - 收缩',
            'peace': 'V字型 - 火山',
            'unknown': '识别中...'
        };
        return names[gesture.type] || '识别中...';
    }
    
    /**
     * 计算两点距离
     */
    distance(p1, p2) {
        return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    }
    
    /**
     * 更新状态显示
     */
    updateStatus(text) {
        if (this.statusElement) {
            this.statusElement.textContent = text;
        }
    }
    
    /**
     * 更新旋转速度UI
     */
    updateRotationUI() {
        const speedElement = document.getElementById('rotation-speed');
        const valueElement = document.getElementById('rotation-speed-value');
        if (speedElement && valueElement) {
            speedElement.value = this.app.config.rotationSpeed;
            valueElement.textContent = this.app.config.rotationSpeed.toFixed(3);
        }
    }
    
    /**
     * 创建手势提示UI
     */
    createGestureHint() {
        this.gestureHint = document.createElement('div');
        this.gestureHint.className = 'gesture-hint';
        this.gestureHint.innerHTML = `
            <div class="hint-content">
                <div class="hint-title">手势控制说明</div>
                <div class="hint-items">
                    <div>✋ 张开手掌 → 爆炸效果</div>
                    <div>✊ 握拳 → 粒子收缩</div>
                    <div>✊ 握拳移动 → 拖动地球位置</div>
                    <div>✌️ V字型 → 火山喷发</div>
                </div>
                <div class="hint-note">点击"启用手势识别"按钮开启摄像头</div>
            </div>
        `;
        document.body.appendChild(this.gestureHint);
        
        // 5秒后隐藏
        setTimeout(() => {
            if (this.gestureHint) {
                this.gestureHint.style.opacity = '0';
                setTimeout(() => {
                    if (this.gestureHint && this.gestureHint.parentNode) {
                        this.gestureHint.parentNode.removeChild(this.gestureHint);
                    }
                }, 500);
            }
        }, 8000);
    }
    
    /**
     * 滚轮事件（备用）
     */
    onWheel(event) {
        event.preventDefault();
        
        const delta = event.deltaY;
        
        if (delta > 0) {
            this.expandParticles();
        } else {
            this.contractParticles();
        }
    }
    
    /**
     * 扩散粒子
     */
    expandParticles() {
        if (!this.app.earth.isExploded && !this.app.earth.isAnimating) {
            // 扩散时自动停止火山喷发
            this.stopVolcanoOnExplosion();
            this.app.earth.pulseExpand(Math.min(this.app.config.explodeForce * 0.3, 50));
        }
    }
    
    /**
     * 收缩粒子
     */
    contractParticles() {
        if (this.app.earth.isExploded) {
            this.app.earth.pulseContract();
        } else if (!this.app.earth.isAnimating) {
            this.app.earth.pulseContract();
        }
    }
    
    dispose() {
        this.stop();
        
        // 移除滚轮事件监听
        const container = this.app.renderer.domElement;
        container.removeEventListener('wheel', this.onWheel);
        
        if (this.toggleButton) {
            this.toggleButton.removeEventListener('click', this.toggle);
        }
        
        if (this.gestureHint && this.gestureHint.parentNode) {
            this.gestureHint.parentNode.removeChild(this.gestureHint);
        }
    }
}
