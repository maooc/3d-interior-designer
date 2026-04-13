import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

let scene, camera, renderer, controls;
let furniture = [];
let selectedObject = null;
let currentMaterial = '#8B4513';
let isDragging = false;
let dragPlane, dragOffset = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

function init() {
  const container = document.getElementById('canvas-container');

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1a1a2e);

  camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(8, 6, 8);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.maxPolarAngle = Math.PI / 2;

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
  scene.add(ambientLight);

  const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
  directionalLight.position.set(5, 10, 5);
  directionalLight.castShadow = true;
  directionalLight.shadow.mapSize.width = 2048;
  directionalLight.shadow.mapSize.height = 2048;
  scene.add(directionalLight);

  const pointLight = new THREE.PointLight(0x00d9ff, 0.3, 20);
  pointLight.position.set(-5, 5, -5);
  scene.add(pointLight);

  createRoom();
  setupEventListeners();
  animate();
}

function createRoom() {
  const floorGeometry = new THREE.PlaneGeometry(20, 20);
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x404040,
    roughness: 0.8
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.name = 'floor';
  scene.add(floor);

  const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x606060,
    roughness: 0.9
  });

  const wallGeometry = new THREE.PlaneGeometry(20, 6);

  const backWall = new THREE.Mesh(wallGeometry, wallMaterial);
  backWall.position.set(0, 3, -10);
  backWall.receiveShadow = true;
  scene.add(backWall);

  const leftWall = new THREE.Mesh(wallGeometry, wallMaterial);
  leftWall.position.set(-10, 3, 0);
  leftWall.rotation.y = Math.PI / 2;
  leftWall.receiveShadow = true;
  scene.add(leftWall);

  const gridHelper = new THREE.GridHelper(20, 20, 0x00d9ff, 0x222222);
  scene.add(gridHelper);
}

function createFurniture(type, material) {
  let geometry, mesh;
  const materialColor = new THREE.Color(material);

  switch (type) {
    case 'sofa':
      const sofaGroup = new THREE.Group();

      const sofaBase = new THREE.Mesh(
        new THREE.BoxGeometry(3, 0.5, 1.2),
        new THREE.MeshStandardMaterial({ color: materialColor, roughness: 0.7 })
      );
      sofaBase.position.y = 0.25;
      sofaBase.castShadow = true;
      sofaBase.receiveShadow = true;
      sofaGroup.add(sofaBase);

      const sofaBack = new THREE.Mesh(
        new THREE.BoxGeometry(3, 0.8, 0.3),
        new THREE.MeshStandardMaterial({ color: materialColor, roughness: 0.7 })
      );
      sofaBack.position.set(0, 0.65, -0.45);
      sofaBack.castShadow = true;
      sofaGroup.add(sofaBack);

      for (let i = 0; i < 3; i++) {
        const armrest = new THREE.Mesh(
          new THREE.BoxGeometry(0.2, 0.6, 1.2),
          new THREE.MeshStandardMaterial({ color: materialColor, roughness: 0.7 })
        );
        armrest.position.set(-1.4 + i * 1.4, 0.55, 0);
        armrest.castShadow = true;
        sofaGroup.add(armrest);
      }

      mesh = sofaGroup;
      break;

    case 'table':
      const tableGroup = new THREE.Group();

      const tableTop = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.1, 1.2),
        new THREE.MeshStandardMaterial({ color: materialColor, roughness: 0.3 })
      );
      tableTop.position.y = 0.8;
      tableTop.castShadow = true;
      tableTop.receiveShadow = true;
      tableGroup.add(tableTop);

      for (let x of [-0.8, 0.8]) {
        for (let z of [-0.5, 0.5]) {
          const leg = new THREE.Mesh(
            new THREE.BoxGeometry(0.1, 0.8, 0.1),
            new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.8 })
          );
          leg.position.set(x, 0.4, z);
          leg.castShadow = true;
          tableGroup.add(leg);
        }
      }

      mesh = tableGroup;
      break;

    case 'bed':
      const bedGroup = new THREE.Group();

      const bedFrame = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.4, 3),
        new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.8 })
      );
      bedFrame.position.y = 0.2;
      bedFrame.castShadow = true;
      bedFrame.receiveShadow = true;
      bedGroup.add(bedFrame);

      const mattress = new THREE.Mesh(
        new THREE.BoxGeometry(2, 0.3, 2.8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 })
      );
      mattress.position.y = 0.55;
      mattress.castShadow = true;
      bedGroup.add(mattress);

      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.2, 0.5),
        new THREE.MeshStandardMaterial({ color: 0xe0e0e0, roughness: 0.9 })
      );
      pillow.position.set(0, 0.8, -1.1);
      pillow.castShadow = true;
      bedGroup.add(pillow);

      mesh = bedGroup;
      break;

    case 'lamp':
      const lampGroup = new THREE.Group();

      const lampPole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.08, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.9 })
      );
      lampPole.position.y = 0.75;
      lampPole.castShadow = true;
      lampGroup.add(lampPole);

      const lampShade = new THREE.Mesh(
        new THREE.ConeGeometry(0.3, 0.4, 8),
        new THREE.MeshStandardMaterial({
          color: 0xffffaa,
          emissive: 0xffffaa,
          emissiveIntensity: 0.3,
          transparent: true,
          opacity: 0.8
        })
      );
      lampShade.position.y = 1.5;
      lampGroup.add(lampShade);

      const lampLight = new THREE.PointLight(0xffffaa, 0.5, 5);
      lampLight.position.y = 1.3;
      lampGroup.add(lampLight);

      mesh = lampGroup;
      break;

    case 'plant':
      const plantGroup = new THREE.Group();

      const pot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.25, 0.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9 })
      );
      pot.position.y = 0.25;
      pot.castShadow = true;
      plantGroup.add(pot);

      const leavesMaterial = new THREE.MeshStandardMaterial({
        color: 0x228B22,
        roughness: 0.8
      });

      for (let i = 0; i < 8; i++) {
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(0.2, 8, 6),
          leavesMaterial
        );
        const angle = (i / 8) * Math.PI * 2;
        leaf.position.set(
          Math.cos(angle) * 0.2,
          0.6 + Math.random() * 0.3,
          Math.sin(angle) * 0.2
        );
        leaf.scale.y = 1.5;
        leaf.castShadow = true;
        plantGroup.add(leaf);
      }

      mesh = plantGroup;
      break;

    case 'tv':
      const tvGroup = new THREE.Group();

      const tvScreen = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 1, 0.1),
        new THREE.MeshStandardMaterial({
          color: 0x111111,
          roughness: 0.1,
          metalness: 0.5
        })
      );
      tvScreen.position.y = 1;
      tvScreen.castShadow = true;
      tvGroup.add(tvScreen);

      const tvDisplay = new THREE.Mesh(
        new THREE.PlaneGeometry(1.6, 0.9),
        new THREE.MeshStandardMaterial({
          color: 0x001133,
          emissive: 0x001133,
          emissiveIntensity: 0.2
        })
      );
      tvDisplay.position.y = 1;
      tvDisplay.position.z = 0.06;
      tvGroup.add(tvDisplay);

      const tvStand = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.5, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 })
      );
      tvStand.position.y = 0.25;
      tvStand.castShadow = true;
      tvGroup.add(tvStand);

      mesh = tvGroup;
      break;

    default:
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ color: materialColor })
      );
  }

  mesh.userData.type = type;
  mesh.position.set(Math.random() * 6 - 3, 0, Math.random() * 6 - 3);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  return mesh;
}

function setupEventListeners() {
  const container = document.getElementById('canvas-container');

  container.addEventListener('click', onMouseClick);
  container.addEventListener('mousemove', onMouseMove);
  container.addEventListener('mousedown', () => isDragging = false);
  container.addEventListener('mouseup', onMouseUp);

  document.addEventListener('keydown', onKeyDown);

  document.querySelectorAll('.furniture-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.dataset.type;
      const furniture = createFurniture(type, currentMaterial);
      scene.add(furniture);
      furnitureArray.push(furniture);
      updateFurnitureCount();
      document.getElementById('info').textContent = `已添加: ${type}`;
    });
  });

  document.querySelectorAll('.material-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.material-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentMaterial = btn.dataset.color;
      document.getElementById('info').textContent = `材质颜色: ${currentMaterial}`;
    });
  });

  window.addEventListener('resize', onWindowResize);
}

let furnitureArray = [];

function onMouseClick(event) {
  const container = document.getElementById('canvas-container');
  mouse.x = (event.clientX / container.clientWidth) * 2 - 1;
  mouse.y = -(event.clientY / container.clientHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const intersects = raycaster.intersectObjects(furnitureArray, true);

  if (intersects.length > 0) {
    let obj = intersects[0].object;
    while (obj.parent && !obj.userData.type) {
      obj = obj.parent;
    }

    if (selectedObject) {
      selectedObject.traverse((child) => {
        if (child.material && child.material.emissive) {
          child.material.emissive.setHex(0x000000);
        }
      });
    }

    selectedObject = obj;
    selectedObject.traverse((child) => {
      if (child.material && child.material.emissive) {
        child.material.emissive.setHex(0x00d9ff);
        child.material.emissiveIntensity = 0.3;
      }
    });

    document.getElementById('info').textContent = `选中: ${obj.userData.type}`;
    isDragging = true;
  } else {
    if (selectedObject) {
      selectedObject.traverse((child) => {
        if (child.material && child.material.emissive) {
          child.material.emissive.setHex(0x000000);
        }
      });
      selectedObject = null;
      document.getElementById('info').textContent = '已取消选中';
    }
  }
}

function onMouseMove(event) {
  if (!selectedObject || !isDragging) return;

  const container = document.getElementById('canvas-container');
  mouse.x = (event.clientX / container.clientWidth) * 2 - 1;
  mouse.y = -(event.clientY / container.clientHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const intersection = new THREE.Vector3();

  raycaster.ray.intersectPlane(plane, intersection);

  selectedObject.position.x = intersection.x;
  selectedObject.position.z = intersection.z;
}

function onMouseUp() {
  isDragging = false;
}

function onKeyDown(event) {
  if (event.key === 'Delete' || event.key === 'Backspace') {
    if (selectedObject) {
      scene.remove(selectedObject);
      const index = furnitureArray.indexOf(selectedObject);
      if (index > -1) {
        furnitureArray.splice(index, 1);
      }
      selectedObject = null;
      updateFurnitureCount();
      document.getElementById('info').textContent = '已删除家具';
    }
  }
}

function updateFurnitureCount() {
  document.getElementById('furniture-count').textContent = furnitureArray.length;
}

function onWindowResize() {
  const container = document.getElementById('canvas-container');
  camera.aspect = container.clientWidth / container.clientHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(container.clientWidth, container.clientHeight);
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

init();