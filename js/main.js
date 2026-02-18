import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ParticleEarth } from './particleEarth.js';
import { Controls } from './controls.js';
import { SpaceBackground } from './spaceBackground.js';
import { VolcanoEffect } from './volcanoEffect.js';
import { GestureControl } from './gestureControl.js';
import { Moon } from './moon.js';

/**
 * 主应用类
 * 初始化Three.js场景、处理渲染循环和用户交互
 */
class App {
    constructor() {
        this.container = document.getElementById('canvas-container');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.earth = null;
        this.spaceBackground = null;
        this.volcano = null;
        this.gestureControl = null;
        this.moon = null;
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2();
        
        // 配置参数
        this.config = {
            particleCount: 5000,
            explodeForce: 150,
            rotationSpeed: 0.002,
            isRotating: true,
            volcanoActive: false
        };
        
        this.init();
    }
    
    /**
     * 初始化应用
     */
    init() {
        this.checkWebGL();
        this.initScene();
        this.initCamera();
        this.initRenderer();
        this.initLights();
        this.initSpaceBackground();
        this.initEarth();
        this.initMoon();
        this.initControls();
        this.initVolcano();  // 移到 initEarth 之后
        this.initGestureControl();
        this.initEventListeners();
        this.initUIControls();
        
        // 开始渲染循环
        this.animate();
    }
    
    /**
     * 检查WebGL支持
     */
    checkWebGL() {
        try {
            const canvas = document.createElement('canvas');
            const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
            if (!gl) {
                document.getElementById('webgl-warning').classList.remove('hidden');
            }
        } catch (e) {
            document.getElementById('webgl-warning').classList.remove('hidden');
        }
    }
    
    /**
     * 初始化场景
     */
    initScene() {
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.FogExp2(0x0a0a1a, 0.0005);
    }
    
    /**
     * 初始化相机
     */
    initCamera() {
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            1,
            2000
        );
        this.camera.position.set(0, 0, 350);
    }
    
    /**
     * 初始化渲染器
     */
    initRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x000000, 0);
        this.container.appendChild(this.renderer.domElement);
    }
    
    /**
     * 初始化光源
     */
    initLights() {
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);
        
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        this.scene.add(directionalLight);
    }
    
    /**
     * 初始化深空背景
     */
    initSpaceBackground() {
        this.spaceBackground = new SpaceBackground(this.scene);
    }
    
    /**
     * 初始化火山效果
     */
    initVolcano() {
        this.volcano = new VolcanoEffect(this.scene, this.earth.mesh);
    }
    
    /**
     * 初始化月球
     */
    initMoon() {
        this.moon = new Moon(this.scene, 100);
    }
    
    /**
     * 初始化手势控制
     */
    initGestureControl() {
        this.gestureControl = new GestureControl(this);
    }
    
    /**
     * 初始化地球
     */
    initEarth() {
        this.earth = new ParticleEarth(this.config.particleCount, 100);
        this.scene.add(this.earth.mesh);
    }
    
    /**
     * 初始化轨道控制器
     */
    initControls() {
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.enableZoom = true;
        this.controls.minDistance = 150;
        this.controls.maxDistance = 600;
        this.controls.autoRotate = false;
    }
    
    /**
     * 初始化事件监听
     */
    initEventListeners() {
        // 窗口大小调整
        window.addEventListener('resize', this.onWindowResize.bind(this));
        
        // 鼠标移动（用于射线检测）
        window.addEventListener('mousemove', this.onMouseMove.bind(this));
        
        // 点击事件
        this.renderer.domElement.addEventListener('click', this.onClick.bind(this));
    }
    
    /**
     * 初始化UI控制
     */
    initUIControls() {
        this.uiControls = new Controls(this);
    }
    
    /**
     * 窗口大小调整处理
     */
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }
    
    /**
     * 鼠标移动处理
     */
    onMouseMove(event) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        
        // 检测是否悬停在地球上
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObject(this.earth.mesh);
        
        if (intersects.length > 0) {
            this.container.classList.add('cursor-pointer');
        } else {
            this.container.classList.remove('cursor-pointer');
        }
    }
    
    /**
     * 点击处理
     */
    onClick(event) {
        this.mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        
        this.raycaster.setFromCamera(this.mouse, this.camera);
        const intersects = this.raycaster.intersectObject(this.earth.mesh);
        
        if (intersects.length > 0) {
            // 地球爆炸/扩散时自动停止火山喷发
            if (this.volcano && !this.earth.isExploded) {
                this.volcano.stopAndClear();
                this.config.volcanoActive = false;
                // 更新UI按钮状态
                const volcanoBtn = document.getElementById('volcano-btn');
                if (volcanoBtn) {
                    volcanoBtn.textContent = '火山喷发';
                    volcanoBtn.classList.remove('btn-volcano-active');
                    volcanoBtn.classList.add('btn-volcano-stopped');
                }
            }
            this.earth.toggleExplosion(this.config.explodeForce);
        }
    }
    
    /**
     * 更新地球旋转和轨道物体
     */
    updateRotation() {
        if (this.config.isRotating && !this.earth.isExploded) {
            this.earth.mesh.rotation.y += this.config.rotationSpeed;
        }
        
        // 更新深空背景
        if (this.spaceBackground) {
            this.spaceBackground.update();
        }
        
        // 更新火山效果
        if (this.volcano) {
            this.volcano.update();
        }
        
        // 更新月球轨道运动
        if (this.moon) {
            this.moon.update();
        }
    }
    
    /**
     * 渲染循环
     */
    animate() {
        requestAnimationFrame(this.animate.bind(this));
        
        this.controls.update();
        this.updateRotation();
        this.renderer.render(this.scene, this.camera);
    }
    
    /**
     * 更新粒子数量
     */
    updateParticleCount(count) {
        this.config.particleCount = count;
        this.scene.remove(this.earth.mesh);
        this.earth.dispose();
        this.earth = new ParticleEarth(count, 100);
        this.scene.add(this.earth.mesh);
        
        // 更新火山效果中的地球引用
        if (this.volcano) {
            this.volcano.earthMesh = this.earth.mesh;
        }
    }
    
    /**
     * 重置场景
     */
    reset() {
        if (this.earth.isExploded) {
            this.earth.assemble();
        }
        this.earth.mesh.rotation.set(0, 0, 0);
        this.earth.mesh.position.set(0, 0, 0);
        this.camera.position.set(0, 0, 350);
        this.controls.reset();
        
        // 重置月球
        if (this.moon) {
            this.moon.orbitAngle = 0;
            this.moon.updatePosition();
        }
    }
}

// 启动应用
const app = new App();
