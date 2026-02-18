import * as THREE from 'three';

/**
 * 月球类
 * 在地球周围轨道运行
 */
export class Moon {
    constructor(scene, earthRadius = 100) {
        this.scene = scene;
        this.earthRadius = earthRadius;
        this.mesh = null;
        this.orbitRadius = earthRadius * 4; // 月球轨道半径是地球半径的4倍
        this.orbitSpeed = 0.005; // 轨道速度
        this.orbitAngle = 0; // 当前轨道角度
        this.rotationSpeed = 0.01; // 自转速度
        
        this.init();
    }
    
    init() {
        // 创建月球组
        this.mesh = new THREE.Group();
        this.mesh.name = 'moon';
        
        // 创建月球主体几何体
        const geometry = new THREE.SphereGeometry(this.earthRadius * 0.27, 64, 64);
        
        // 创建月球材质 - 原方案灰白色
        const material = new THREE.MeshPhongMaterial({
            color: 0xcccccc,          // 基础颜色：灰白色
            emissive: 0x222222,       // 微弱自发光
            emissiveIntensity: 0.1,
            shininess: 5,             // 低光泽度
            flatShading: false
        });
        
        this.moonBody = new THREE.Mesh(geometry, material);
        this.mesh.add(this.moonBody);
        
        // 添加月球表面陨石坑细节
        this.addSurfaceDetails();
        
        // 设置初始位置
        this.updatePosition();
        
        this.scene.add(this.mesh);
        
        // 添加轨道线（可选，视觉效果）
        this.createOrbitLine();
    }
    
    /**
     * 添加月球表面细节（著名陨石坑）
     */
    addSurfaceDetails() {
        const moonRadius = this.earthRadius * 0.27;
        
        // 著名陨石坑数据（名称、纬度、经度、大小）
        const craters = [
            { name: 'Tycho', lat: -43.3, lon: -11.2, size: 0.12 },      // 第谷坑
            { name: 'Copernicus', lat: 10.0, lon: -20.0, size: 0.10 },  // 哥白尼坑
            { name: 'Kepler', lat: 8.1, lon: -38.0, size: 0.06 },       // 开普勒坑
            { name: 'Aristarchus', lat: 23.7, lon: -47.4, size: 0.05 }, // 阿里斯塔克坑
            { name: 'Plato', lat: 51.6, lon: -9.3, size: 0.08 },        // 柏拉图坑
        ];
        
        // 创建陨石坑粒子系统
        const particleCount = craters.length * 20;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const colors = new Float32Array(particleCount * 3);
        const sizes = new Float32Array(particleCount);
        
        // 陨石坑颜色（深灰色）
        const craterColor = { r: 0.4, g: 0.4, b: 0.4 };
        
        let index = 0;
        craters.forEach(crater => {
            // 每个陨石坑生成多个粒子形成圆形
            const particlesPerCrater = 20;
            const craterLat = crater.lat * Math.PI / 180;
            const craterLon = crater.lon * Math.PI / 180;
            const craterSize = crater.size;
            
            for (let i = 0; i < particlesPerCrater; i++) {
                // 在陨石坑周围随机分布
                const angle = (i / particlesPerCrater) * Math.PI * 2;
                const radius = craterSize * (0.3 + Math.random() * 0.7);
                
                // 计算相对于陨石坑中心的位置
                const dLat = radius * Math.cos(angle) * 0.5;
                const dLon = radius * Math.sin(angle) * 0.5;
                
                const lat = craterLat + dLat;
                const lon = craterLon + dLon;
                
                // 转换为3D坐标
                const r = moonRadius + 0.2;
                positions[index * 3] = r * Math.cos(lat) * Math.cos(lon);
                positions[index * 3 + 1] = r * Math.sin(lat);
                positions[index * 3 + 2] = r * Math.cos(lat) * Math.sin(lon);
                
                // 颜色变化
                const variation = (Math.random() - 0.5) * 0.1;
                colors[index * 3] = craterColor.r + variation;
                colors[index * 3 + 1] = craterColor.g + variation;
                colors[index * 3 + 2] = craterColor.b + variation;
                
                sizes[index] = 2 + Math.random() * 2;
                index++;
            }
        });
        
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
        
        const material = new THREE.PointsMaterial({
            size: 2,
            vertexColors: true,
            transparent: true,
            opacity: 0.8,
            sizeAttenuation: true
        });
        
        this.craterSystem = new THREE.Points(geometry, material);
        this.mesh.add(this.craterSystem);
    }
    
    /**
     * 创建轨道线
     */
    createOrbitLine() {
        const orbitPoints = [];
        const segments = 64;
        
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            orbitPoints.push(new THREE.Vector3(
                Math.cos(angle) * this.orbitRadius,
                0,
                Math.sin(angle) * this.orbitRadius
            ));
        }
        
        const orbitGeometry = new THREE.BufferGeometry().setFromPoints(orbitPoints);
        const orbitMaterial = new THREE.LineBasicMaterial({
            color: 0x444444,
            transparent: true,
            opacity: 0.2
        });
        
        this.orbitLine = new THREE.Line(orbitGeometry, orbitMaterial);
        this.scene.add(this.orbitLine);
    }
    
    /**
     * 更新月球位置
     */
    updatePosition() {
        const x = Math.cos(this.orbitAngle) * this.orbitRadius;
        const z = Math.sin(this.orbitAngle) * this.orbitRadius;
        
        this.mesh.position.set(x, 0, z);
    }
    
    /**
     * 更新月球（轨道运动和自转）
     */
    update() {
        // 更新轨道角度
        this.orbitAngle += this.orbitSpeed;
        
        // 更新位置
        this.updatePosition();
        
        // 自转
        this.mesh.rotation.y += this.rotationSpeed;
    }
    
    /**
     * 设置轨道速度
     */
    setOrbitSpeed(speed) {
        this.orbitSpeed = speed;
    }
    
    /**
     * 设置轨道半径
     */
    setOrbitRadius(radius) {
        this.orbitRadius = radius;
        this.updatePosition();
        
        // 更新轨道线
        if (this.orbitLine) {
            this.scene.remove(this.orbitLine);
            this.createOrbitLine();
        }
    }
    
    dispose() {
        if (this.mesh) {
            this.scene.remove(this.mesh);
            // 递归清理所有子对象
            this.mesh.traverse((child) => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) {
                    if (Array.isArray(child.material)) {
                        child.material.forEach(m => m.dispose());
                    } else {
                        child.material.dispose();
                    }
                }
            });
        }
        if (this.orbitLine) {
            this.scene.remove(this.orbitLine);
            this.orbitLine.geometry.dispose();
            this.orbitLine.material.dispose();
        }
    }
}
