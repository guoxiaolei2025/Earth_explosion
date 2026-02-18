import * as THREE from 'three';

/**
 * 火山喷发特效类
 * 实现蘑菇云效果的火山喷发
 */
export class VolcanoEffect {
    constructor(scene, earthMesh, earthRadius = 100) {
        this.scene = scene;
        this.earthMesh = earthMesh;
        this.earthRadius = earthRadius;
        this.particles = [];
        this.maxParticles = 2000; // 增加最大粒子数以支持更壮观的喷发
        this.isActive = false;
        this.volcanoes = [];
        
        // 记录地球上一帧位置，用于计算偏移
        this.lastEarthPosition = earthMesh.position.clone();
        
        this.init();
    }
    
    init() {
        // 定义全球四大火山带的代表性火山
        this.volcanoes = [
            // ========== 环太平洋火山带（火环）==========
            {
                name: '富士山',
                // 日本: 纬度35.36, 经度138.73
                lat: 35.36 * Math.PI / 180,
                lon: 138.73 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 100,
                zone: '环太平洋火山带'
            },
            {
                name: '默拉皮火山',
                // 印度尼西亚爪哇岛: 纬度-7.54, 经度110.44
                lat: -7.54 * Math.PI / 180,
                lon: 110.44 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 90,
                zone: '环太平洋火山带'
            },
            {
                name: '圣海伦斯火山',
                // 美国华盛顿州: 纬度46.20, 经度-122.19
                lat: 46.20 * Math.PI / 180,
                lon: -122.19 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 110,
                zone: '环太平洋火山带'
            },
            {
                name: '科托帕克希火山',
                // 厄瓜多尔: 纬度-0.68, 经度-78.44
                lat: -0.68 * Math.PI / 180,
                lon: -78.44 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 105,
                zone: '环太平洋火山带'
            },
            
            // ========== 阿尔卑斯-喜马拉雅火山带 ==========
            {
                name: '埃特纳火山',
                // 意大利西西里岛: 纬度37.75, 经度14.99
                lat: 37.75 * Math.PI / 180,
                lon: 14.99 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 95,
                zone: '阿尔卑斯-喜马拉雅火山带'
            },
            {
                name: '维苏威火山',
                // 意大利那不勒斯: 纬度40.82, 经度14.43
                lat: 40.82 * Math.PI / 180,
                lon: 14.43 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 115,
                zone: '阿尔卑斯-喜马拉雅火山带'
            },
            
            // ========== 东非裂谷火山带 ==========
            {
                name: '乞力马扎罗山',
                // 坦桑尼亚: 纬度-3.07, 经度37.35
                lat: -3.07 * Math.PI / 180,
                lon: 37.35 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 125,
                zone: '东非裂谷火山带'
            },
            {
                name: '尼拉贡戈火山',
                // 刚果民主共和国: 纬度-1.52, 经度29.25
                lat: -1.52 * Math.PI / 180,
                lon: 29.25 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 100,
                zone: '东非裂谷火山带'
            },
            
            // ========== 大洋中脊火山带 ==========
            {
                name: '冰岛火山',
                // 冰岛: 纬度64.96, 经度-19.02
                lat: 64.96 * Math.PI / 180,
                lon: -19.02 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 120,
                zone: '大洋中脊火山带'
            },
            {
                name: '亚速尔火山',
                // 葡萄牙亚速尔群岛: 纬度38.72, 经度-28.03
                lat: 38.72 * Math.PI / 180,
                lon: -28.03 * Math.PI / 180,
                lastEmit: 0,
                emitInterval: 130,
                zone: '大洋中脊火山带'
            }
        ];
    }
    
    /**
     * 经纬度转3D坐标（包含地球当前位置偏移）
     */
    latLonTo3D(lat, lon) {
        const x = this.earthRadius * Math.cos(lat) * Math.cos(lon);
        const y = this.earthRadius * Math.sin(lat);
        const z = this.earthRadius * Math.cos(lat) * Math.sin(lon);
        
        // 加上地球当前位置偏移
        const earthPos = this.earthMesh.position;
        return new THREE.Vector3(x + earthPos.x, y + earthPos.y, z + earthPos.z);
    }
    
    /**
     * 激活火山效果
     */
    activate() {
        this.isActive = true;
    }
    
    /**
     * 停用火山效果
     */
    deactivate() {
        this.isActive = false;
    }
    
    /**
     * 立即停止火山效果并清除所有粒子
     * 用于地球爆炸/扩散时自动取消火山
     */
    stopAndClear() {
        this.isActive = false;
        // 清除所有现有粒子
        this.particles = [];
        // 更新粒子系统以清除显示
        this.updateParticleSystem();
    }
    
    /**
     * 切换火山效果
     */
    toggle() {
        this.isActive = !this.isActive;
        return this.isActive;
    }
    
    /**
     * 发射蘑菇云粒子
     */
    emitMushroomCloud(volcano) {
        if (this.particles.length >= this.maxParticles) return;
        
        // 获取火山位置
        const pos = this.latLonTo3D(volcano.lat, volcano.lon);
        const direction = pos.clone().normalize();
        
        // 发射一批粒子形成壮观蘑菇云（大幅增加粒子数量）
        const particleCount = 25 + Math.floor(Math.random() * 15);
        
        for (let i = 0; i < particleCount; i++) {
            // 计算粒子初始位置（火山口）
            const startPos = pos.clone().add(direction.clone().multiplyScalar(2));
            
            // 蘑菇云效果：更壮观的喷发
            const spreadAngle = (Math.random() - 0.5) * 1.2; // 大幅增加扩散角度
            
            // 速度方向：更强的向上喷发速度
            const velocity = direction.clone().multiplyScalar(2.0 + Math.random() * 2.5);
            
            // 添加切向扩散（大幅增大扩散范围）
            const tangent = new THREE.Vector3(-direction.z, 0, direction.x).normalize();
            velocity.add(tangent.multiplyScalar(spreadAngle * 4.0));
            velocity.add(new THREE.Vector3(0, spreadAngle * 2.0, 0));
            
            // 添加随机爆发方向变化
            const randomDir = new THREE.Vector3(
                (Math.random() - 0.5) * 0.8,
                (Math.random() - 0.5) * 0.8,
                (Math.random() - 0.5) * 0.8
            );
            velocity.add(randomDir);
            
            // 粒子颜色：红色 -> 橙色 -> 黄色 -> 灰色烟云
            const colorPhase = Math.random();
            let r, g, b, size;
            
            if (colorPhase < 0.3) {
                // 炽热岩浆（亮黄白色）
                r = 1.0;
                g = 0.85 + Math.random() * 0.15;
                b = 0.4 + Math.random() * 0.3;
                size = 4 + Math.random() * 3;
            } else if (colorPhase < 0.6) {
                // 高温熔岩（橙红色）
                r = 1.0;
                g = 0.4 + Math.random() * 0.3;
                b = 0.1 + Math.random() * 0.1;
                size = 5 + Math.random() * 4;
            } else {
                // 烟云（深灰到浅灰）
                const gray = 0.3 + Math.random() * 0.4;
                r = gray;
                g = gray * 0.9;
                b = gray * 0.8;
                size = 6 + Math.random() * 5;
            }
            
            // 创建粒子
            const particle = {
                position: startPos.clone(),
                velocity: velocity,
                originalVelocity: velocity.clone(),
                color: { r, g, b },
                size: size,
                originalSize: size,
                life: 0,
                maxLife: 250 + Math.random() * 150, // 增加粒子生命周期
                phase: 'rise', // rise -> spread -> fall
                direction: direction.clone(),
                spreadFactor: 1.2 + Math.random() * 1.0 // 增加扩散因子
            };
            
            this.particles.push(particle);
        }
    }
    
    /**
     * 更新所有粒子
     */
    update() {
        // 计算地球位置偏移
        const earthPosDelta = this.earthMesh.position.clone().sub(this.lastEarthPosition);
        
        // 如果地球移动了，更新所有粒子位置
        if (earthPosDelta.length() > 0.001) {
            for (const p of this.particles) {
                p.position.add(earthPosDelta);
            }
        }
        
        // 更新记录的地球位置
        this.lastEarthPosition.copy(this.earthMesh.position);
        
        if (this.isActive) {
            const now = Date.now();
            
            // 从每个火山发射粒子
            this.volcanoes.forEach(volcano => {
                if (now - volcano.lastEmit > volcano.emitInterval) {
                    this.emitMushroomCloud(volcano);
                    volcano.lastEmit = now;
                }
            });
        }
        
        // 更新粒子
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.life++;
            
            const lifeRatio = p.life / p.maxLife;
            
            // 蘑菇云物理模拟
            if (lifeRatio < 0.3) {
                // 上升阶段（降低上升速度）
                p.position.add(p.velocity.clone().multiplyScalar(0.7));
                p.velocity.multiplyScalar(0.95);
            } else if (lifeRatio < 0.6) {
                // 扩散阶段：向四周扩散，形成蘑菇云顶部（增大扩散）
                const spreadDir = p.direction.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
                const spreadForce = spreadDir.multiplyScalar(p.spreadFactor * 0.7);
                p.position.add(p.velocity.clone().multiplyScalar(0.3));
                p.position.add(spreadForce);
                p.velocity.multiplyScalar(0.9);
            } else {
                // 下落阶段：缓慢下落并消散
                p.position.add(p.velocity.clone().multiplyScalar(0.15));
                p.velocity.multiplyScalar(0.85);
                
                // 添加微弱下落
                const gravity = p.direction.clone().multiplyScalar(-0.08);
                p.position.add(gravity);
            }
            
            // 尺寸变化：先膨胀后收缩
            if (lifeRatio < 0.5) {
                p.size = p.originalSize * (1 + lifeRatio * 2);
            } else {
                p.size = p.originalSize * (2 - lifeRatio);
            }
            
            // 移除过期粒子
            if (p.life >= p.maxLife) {
                this.particles.splice(i, 1);
            }
        }
        
        // 更新Three.js粒子系统
        this.updateParticleSystem();
    }
    
    /**
     * 更新Three.js粒子系统
     */
    updateParticleSystem() {
        // 移除旧的粒子系统
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
            this.particleSystem.geometry.dispose();
            this.particleSystem.material.dispose();
        }
        
        if (this.particles.length === 0) return;
        
        // 创建新的粒子系统
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particles.length * 3);
        const colors = new Float32Array(this.particles.length * 3);
        const sizes = new Float32Array(this.particles.length);
        
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            positions[i * 3] = p.position.x;
            positions[i * 3 + 1] = p.position.y;
            positions[i * 3 + 2] = p.position.z;
            
            // 透明度随生命周期变化
            const lifeRatio = p.life / p.maxLife;
            const alpha = 1 - Math.pow(lifeRatio, 2);
            
            colors[i * 3] = p.color.r * alpha;
            colors[i * 3 + 1] = p.color.g * alpha;
            colors[i * 3 + 2] = p.color.b * alpha;
            
            sizes[i] = p.size;
        }
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        // 使用自定义着色器创建圆形粒子
        const material = new THREE.ShaderMaterial({
            uniforms: {
                pointSize: { value: 3.0 }
            },
            vertexShader: `
                attribute float size;
                attribute vec3 color;
                varying vec3 vColor;
                void main() {
                    vColor = color;
                    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
                    gl_PointSize = size * (300.0 / -mvPosition.z);
                    gl_Position = projectionMatrix * mvPosition;
                }
            `,
            fragmentShader: `
                varying vec3 vColor;
                void main() {
                    // 创建圆形粒子
                    vec2 center = gl_PointCoord - vec2(0.5);
                    float dist = length(center);
                    if (dist > 0.5) discard;
                    
                    // 柔和边缘
                    float alpha = 1.0 - smoothstep(0.3, 0.5, dist);
                    gl_FragColor = vec4(vColor, alpha);
                }
            `,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        
        this.particleSystem = new THREE.Points(geometry, material);
        this.scene.add(this.particleSystem);
    }
    
    /**
     * 设置最大粒子数
     */
    setMaxParticles(max) {
        this.maxParticles = max;
    }
    
    dispose() {
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
            this.particleSystem.geometry.dispose();
            this.particleSystem.material.dispose();
        }
        this.particles = [];
    }
}
