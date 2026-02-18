import * as THREE from 'three';

/**
 * 粒子地球类
 * 使用球面坐标系生成均匀分布的粒子，通过噪声模拟陆地分布
 */
export class ParticleEarth {
    constructor(particleCount = 5000, radius = 100) {
        this.particleCount = particleCount;
        this.radius = radius;
        this.geometry = null;
        this.material = null;
        this.mesh = null;
        
        // 粒子数据数组
        this.positions = null;
        this.originalPositions = null;
        this.colors = null;
        this.sizes = null;
        this.explodeDirections = null;
        this.isLand = null;
        
        // 动画状态
        this.animationProgress = 0;
        this.isExploded = false;
        this.isAnimating = false;
        
        this.init();
    }
    
    init() {
        this.generateParticles();
        this.createMaterial();
        this.mesh = new THREE.Points(this.geometry, this.material);
        this.mesh.name = 'particleEarth';
    }
    
    generateParticles() {
        this.geometry = new THREE.BufferGeometry();
        
        const count = this.particleCount;
        this.positions = new Float32Array(count * 3);
        this.originalPositions = new Float32Array(count * 3);
        this.colors = new Float32Array(count * 3);
        this.sizes = new Float32Array(count);
        this.explodeDirections = new Float32Array(count * 3);
        this.isLand = new Uint8Array(count);
        
        const phi = Math.PI * (3 - Math.sqrt(5));
        
        for (let i = 0; i < count; i++) {
            const y = 1 - (i / (count - 1)) * 2;
            const radiusAtY = Math.sqrt(1 - y * y);
            const theta = phi * i;
            
            const x = Math.cos(theta) * radiusAtY;
            const z = Math.sin(theta) * radiusAtY;
            
            const noise = (Math.random() - 0.5) * 0.05;
            const r = this.radius * (1 + noise);
            
            const px = x * r;
            const py = y * r;
            const pz = z * r;
            
            this.positions[i * 3] = px;
            this.positions[i * 3 + 1] = py;
            this.positions[i * 3 + 2] = pz;
            
            this.originalPositions[i * 3] = px;
            this.originalPositions[i * 3 + 1] = py;
            this.originalPositions[i * 3 + 2] = pz;
            
            this.explodeDirections[i * 3] = x;
            this.explodeDirections[i * 3 + 1] = y;
            this.explodeDirections[i * 3 + 2] = z;
            
            const landNoise = this.generateLandNoise(x, y, z);
            const isLandParticle = landNoise > 0.35;
            this.isLand[i] = isLandParticle ? 1 : 0;
            
            if (isLandParticle) {
                // 陆地颜色：根据噪声值区分森林、草原、沙漠、山脉
                const variation = Math.random() * 0.15;
                if (landNoise > 0.8) {
                    // 深绿色森林
                    this.colors[i * 3] = 0.15 + variation;
                    this.colors[i * 3 + 1] = 0.45 + variation * 0.5;
                    this.colors[i * 3 + 2] = 0.1 + variation * 0.3;
                } else if (landNoise > 0.6) {
                    // 浅绿色草原
                    this.colors[i * 3] = 0.4 + variation;
                    this.colors[i * 3 + 1] = 0.55 + variation * 0.4;
                    this.colors[i * 3 + 2] = 0.2 + variation * 0.3;
                } else if (landNoise > 0.5 && y < 0.3 && y > -0.3) {
                    // 沙漠/干旱地区（赤道附近）
                    this.colors[i * 3] = 0.75 + variation * 0.2;
                    this.colors[i * 3 + 1] = 0.6 + variation * 0.2;
                    this.colors[i * 3 + 2] = 0.3 + variation * 0.2;
                } else {
                    // 混合地形
                    this.colors[i * 3] = 0.3 + variation;
                    this.colors[i * 3 + 1] = 0.5 + variation * 0.4;
                    this.colors[i * 3 + 2] = 0.2 + variation * 0.3;
                }
            } else {
                // 海洋颜色：深蓝到浅蓝渐变
                const depth = 1 - landNoise / 0.35;
                const variation = Math.random() * 0.1;
                this.colors[i * 3] = 0.05 + depth * 0.1 + variation;
                this.colors[i * 3 + 1] = 0.25 + depth * 0.3 + variation;
                this.colors[i * 3 + 2] = 0.5 + depth * 0.4 + variation;
            }
            
            this.sizes[i] = 1.5 + Math.random() * 1.5;
        }
        
        this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
        this.geometry.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
        this.geometry.setAttribute('size', new THREE.BufferAttribute(this.sizes, 1));
    }
    
    generateLandNoise(x, y, z) {
        // 更详细的大陆分布数据
        const continents = [
            // 亚洲
            { lat: 0.4, lon: 1.2, size: 0.5, intensity: 1.0 },
            { lat: 0.3, lon: 1.0, size: 0.4, intensity: 0.9 },
            { lat: 0.5, lon: 1.4, size: 0.35, intensity: 0.8 },
            // 欧洲
            { lat: 0.6, lon: 0.3, size: 0.25, intensity: 0.7 },
            { lat: 0.55, lon: 0.4, size: 0.2, intensity: 0.6 },
            // 非洲
            { lat: 0.1, lon: 0.4, size: 0.35, intensity: 0.9 },
            { lat: -0.1, lon: 0.35, size: 0.3, intensity: 0.8 },
            // 北美洲
            { lat: 0.5, lon: -1.2, size: 0.4, intensity: 0.9 },
            { lat: 0.3, lon: -1.0, size: 0.35, intensity: 0.8 },
            { lat: 0.6, lon: -1.4, size: 0.25, intensity: 0.7 },
            // 南美洲
            { lat: -0.1, lon: -0.8, size: 0.3, intensity: 0.8 },
            { lat: -0.3, lon: -0.7, size: 0.25, intensity: 0.7 },
            // 澳大利亚
            { lat: -0.5, lon: 2.2, size: 0.2, intensity: 0.6 },
            // 南极洲
            { lat: -0.85, lon: 0, size: 0.4, intensity: 0.5 },
            // 格陵兰
            { lat: 0.75, lon: -0.6, size: 0.15, intensity: 0.5 },
            // 日本群岛
            { lat: 0.6, lon: 2.4, size: 0.08, intensity: 0.4 },
            // 英国群岛
            { lat: 0.9, lon: 0.0, size: 0.06, intensity: 0.35 },
            // 新西兰
            { lat: -0.7, lon: 2.9, size: 0.06, intensity: 0.3 },
        ];
        
        let noise = 0;
        const lat = Math.asin(Math.max(-1, Math.min(1, y)));
        let lon = Math.atan2(z, x);
        
        for (const continent of continents) {
            let dLat = lat - continent.lat;
            let dLon = lon - continent.lon;
            
            // 处理经度环绕
            if (dLon > Math.PI) dLon -= 2 * Math.PI;
            if (dLon < -Math.PI) dLon += 2 * Math.PI;
            
            const dist = Math.sqrt(dLat * dLat + dLon * dLon);
            const contribution = Math.max(0, 1 - dist / continent.size) * continent.intensity;
            noise += contribution;
        }
        
        // 添加多层噪声增加细节
        noise += (Math.random() - 0.5) * 0.2;
        noise += Math.sin(lat * 10) * Math.cos(lon * 10) * 0.05;
        noise += Math.sin(lat * 20 + lon * 15) * 0.03;
        
        return Math.min(1, Math.max(0, noise));
    }
    
    createMaterial() {
        this.material = new THREE.PointsMaterial({
            size: 2,
            vertexColors: true,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
    }
    
    updateParticleCount(newCount) {
        this.particleCount = newCount;
        if (this.geometry) this.geometry.dispose();
        if (this.material) this.material.dispose();
        this.init();
    }
    
    explode(force = 150, duration = 1500) {
        if (this.isExploded || this.isAnimating) return;
        
        this.isAnimating = true;
        this.isExploded = true;
        this.animationProgress = 0;
        
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            this.animationProgress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - this.animationProgress, 3);
            
            for (let i = 0; i < this.particleCount; i++) {
                const ox = this.originalPositions[i * 3];
                const oy = this.originalPositions[i * 3 + 1];
                const oz = this.originalPositions[i * 3 + 2];
                
                const dx = this.explodeDirections[i * 3];
                const dy = this.explodeDirections[i * 3 + 1];
                const dz = this.explodeDirections[i * 3 + 2];
                
                const randomOffset = (Math.random() - 0.5) * force * 0.5;
                
                this.positions[i * 3] = ox + dx * force * easeProgress + randomOffset * easeProgress;
                this.positions[i * 3 + 1] = oy + dy * force * easeProgress + randomOffset * easeProgress;
                this.positions[i * 3 + 2] = oz + dz * force * easeProgress + randomOffset * easeProgress;
            }
            
            this.geometry.attributes.position.needsUpdate = true;
            
            if (this.animationProgress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.isAnimating = false;
            }
        };
        
        animate();
    }
    
    assemble(duration = 2000) {
        if (!this.isExploded || this.isAnimating) return;
        
        this.isAnimating = true;
        this.isExploded = false;
        this.animationProgress = 0;
        
        const startPositions = new Float32Array(this.positions);
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            this.animationProgress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - this.animationProgress, 3);
            
            for (let i = 0; i < this.particleCount; i++) {
                const sx = startPositions[i * 3];
                const sy = startPositions[i * 3 + 1];
                const sz = startPositions[i * 3 + 2];
                
                const tx = this.originalPositions[i * 3];
                const ty = this.originalPositions[i * 3 + 1];
                const tz = this.originalPositions[i * 3 + 2];
                
                this.positions[i * 3] = sx + (tx - sx) * easeProgress;
                this.positions[i * 3 + 1] = sy + (ty - sy) * easeProgress;
                this.positions[i * 3 + 2] = sz + (tz - sz) * easeProgress;
            }
            
            this.geometry.attributes.position.needsUpdate = true;
            
            if (this.animationProgress < 1) {
                requestAnimationFrame(animate);
            } else {
                this.isAnimating = false;
            }
        };
        
        animate();
    }
    
    toggleExplosion(force = 150) {
        if (this.isExploded) {
            this.assemble();
        } else {
            this.explode(force);
        }
    }
    
    /**
     * 脉冲扩散效果（手势控制用）
     */
    pulseExpand(force = 30, duration = 300) {
        if (this.isAnimating) return;
        
        const originalPositions = new Float32Array(this.originalPositions);
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = Math.sin(progress * Math.PI);
            
            for (let i = 0; i < this.particleCount; i++) {
                const ox = originalPositions[i * 3];
                const oy = originalPositions[i * 3 + 1];
                const oz = originalPositions[i * 3 + 2];
                
                const dx = this.explodeDirections[i * 3];
                const dy = this.explodeDirections[i * 3 + 1];
                const dz = this.explodeDirections[i * 3 + 2];
                
                this.positions[i * 3] = ox + dx * force * easeProgress;
                this.positions[i * 3 + 1] = oy + dy * force * easeProgress;
                this.positions[i * 3 + 2] = oz + dz * force * easeProgress;
            }
            
            this.geometry.attributes.position.needsUpdate = true;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }
    
    /**
     * 脉冲收缩效果（手势控制用）
     */
    pulseContract(duration = 300) {
        if (this.isAnimating) return;
        
        const startPositions = new Float32Array(this.positions);
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = 1 - Math.pow(1 - progress, 2);
            
            for (let i = 0; i < this.particleCount; i++) {
                const sx = startPositions[i * 3];
                const sy = startPositions[i * 3 + 1];
                const sz = startPositions[i * 3 + 2];
                
                const tx = this.originalPositions[i * 3];
                const ty = this.originalPositions[i * 3 + 1];
                const tz = this.originalPositions[i * 3 + 2];
                
                this.positions[i * 3] = sx + (tx - sx) * easeProgress;
                this.positions[i * 3 + 1] = sy + (ty - sy) * easeProgress;
                this.positions[i * 3 + 2] = sz + (tz - sz) * easeProgress;
            }
            
            this.geometry.attributes.position.needsUpdate = true;
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            }
        };
        
        animate();
    }
    
    dispose() {
        if (this.geometry) this.geometry.dispose();
        if (this.material) this.material.dispose();
    }
}
