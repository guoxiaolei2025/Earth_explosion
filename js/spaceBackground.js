import * as THREE from 'three';

/**
 * 深空背景类
 * 包含恒星、行星效果
 */
export class SpaceBackground {
    constructor(scene) {
        this.scene = scene;
        this.stars = null;
        this.planets = [];
        
        this.init();
    }
    
    init() {
        this.createStars();
        this.createPlanets();
    }
    
    /**
     * 创建恒星背景（增强版）
     */
    createStars() {
        const starGeometry = new THREE.BufferGeometry();
        const starCount = 3000; // 增加恒星数量
        
        const positions = new Float32Array(starCount * 3);
        const colors = new Float32Array(starCount * 3);
        const sizes = new Float32Array(starCount);
        
        for (let i = 0; i < starCount; i++) {
            // 球面分布
            const r = 600 + Math.random() * 600;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
            
            // 恒星颜色变化（蓝白黄红）
            const colorType = Math.random();
            if (colorType < 0.6) {
                // 白色恒星
                colors[i * 3] = 0.9 + Math.random() * 0.1;
                colors[i * 3 + 1] = 0.9 + Math.random() * 0.1;
                colors[i * 3 + 2] = 1.0;
            } else if (colorType < 0.8) {
                // 蓝色恒星
                colors[i * 3] = 0.6 + Math.random() * 0.2;
                colors[i * 3 + 1] = 0.7 + Math.random() * 0.2;
                colors[i * 3 + 2] = 1.0;
            } else if (colorType < 0.95) {
                // 黄色恒星
                colors[i * 3] = 1.0;
                colors[i * 3 + 1] = 0.8 + Math.random() * 0.2;
                colors[i * 3 + 2] = 0.4 + Math.random() * 0.2;
            } else {
                // 红色恒星
                colors[i * 3] = 1.0;
                colors[i * 3 + 1] = 0.3 + Math.random() * 0.3;
                colors[i * 3 + 2] = 0.2 + Math.random() * 0.2;
            }
            
            sizes[i] = 0.5 + Math.random() * 2.5;
        }
        
        starGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        starGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        starGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        const starMaterial = new THREE.PointsMaterial({
            size: 2,
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true
        });
        
        this.stars = new THREE.Points(starGeometry, starMaterial);
        this.scene.add(this.stars);
    }
    
    /**
     * 创建行星
     */
    createPlanets() {
        const planetConfigs = [
            { radius: 15, distance: 350, color: 0xff6b35, speed: 0.0003, emissive: 0xff4500, name: '火星' },
            { radius: 25, distance: 450, color: 0xffa500, speed: 0.0002, emissive: 0xff8c00, name: '木星' },
            { radius: 8, distance: 280, color: 0x87ceeb, speed: 0.0005, emissive: 0x4682b4, name: '海王星' }
        ];
        
        planetConfigs.forEach(config => {
            const geometry = new THREE.SphereGeometry(config.radius, 32, 32);
            const material = new THREE.MeshStandardMaterial({
                color: config.color,
                emissive: config.emissive,
                emissiveIntensity: 0.3,
                roughness: 0.7,
                metalness: 0.3
            });
            
            const planet = new THREE.Mesh(geometry, material);
            
            // 随机初始位置
            const angle = Math.random() * Math.PI * 2;
            planet.position.x = Math.cos(angle) * config.distance;
            planet.position.z = Math.sin(angle) * config.distance;
            planet.position.y = (Math.random() - 0.5) * 100;
            
            planet.userData = {
                distance: config.distance,
                speed: config.speed,
                angle: angle,
                name: config.name
            };
            
            // 添加行星环（仅对部分行星）
            if (config.name === '木星') {
                const ringGeometry = new THREE.RingGeometry(30, 40, 64);
                const ringMaterial = new THREE.MeshBasicMaterial({
                    color: 0xc4a484,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.6
                });
                const ring = new THREE.Mesh(ringGeometry, ringMaterial);
                ring.rotation.x = Math.PI / 2.5;
                planet.add(ring);
            }
            
            this.planets.push(planet);
            this.scene.add(planet);
        });
    }
    
    /**
     * 更新所有背景元素
     */
    update() {
        // 更新恒星闪烁
        if (this.stars) {
            this.stars.rotation.y += 0.0001;
            this.stars.rotation.x += 0.00005;
        }
        
        // 更新行星轨道
        this.planets.forEach(planet => {
            planet.userData.angle += planet.userData.speed;
            planet.position.x = Math.cos(planet.userData.angle) * planet.userData.distance;
            planet.position.z = Math.sin(planet.userData.angle) * planet.userData.distance;
            planet.rotation.y += 0.005;
        });
    }
    
    dispose() {
        if (this.stars) {
            this.stars.geometry.dispose();
            this.stars.material.dispose();
            this.scene.remove(this.stars);
        }
        
        this.planets.forEach(planet => {
            planet.geometry.dispose();
            planet.material.dispose();
            this.scene.remove(planet);
        });
    }
}
