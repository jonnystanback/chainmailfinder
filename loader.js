// ========== THREE.JS LOADING SCREEN ==========
// Premium 3D Helmet Loader with Three.js

(function() {

  var CONFIG = {
    HELMET_PATH: 'assets/helmet.glb',
    MIN_LOAD_TIME: 2500,
    ROTATION_SPEED: 0.02,
    BOB_AMOUNT: 0.15
  };

  var progress = 0;
  var startTime = Date.now();

  function setProgress(val) {
    progress = Math.max(progress, val);
    var bar = document.getElementById('loader-progress');
    var text = document.getElementById('loader-percentage');
    if (bar) bar.style.width = progress + '%';
    if (text) text.textContent = Math.round(progress) + '%';
  }

  function complete() {
    setProgress(100);
    setTimeout(function() {
      var loader = document.getElementById('loader');
      if (loader) {
        loader.classList.add('fade-out');
        document.body.classList.add('loaded');
        setTimeout(function() {
          loader.style.display = 'none';
        }, 700);
      }
    }, 500);
  }

  function init() {
    var canvas = document.getElementById('helmet-canvas');
    var container = document.getElementById('helmet-container');

    if (!canvas || !container || typeof THREE === 'undefined') {
      console.log('Missing elements or THREE');
      complete();
      return;
    }

    // Setup scene
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.z = 3;

    var renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setSize(250, 250);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    // Premium lighting setup - brighter
    var ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    // Key light (main light) - brighter
    var keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(5, 5, 5);
    scene.add(keyLight);

    // Front fill light
    var frontLight = new THREE.DirectionalLight(0xffffff, 1.5);
    frontLight.position.set(0, 0, 5);
    scene.add(frontLight);

    // Rim light (back light for glow effect)
    var rimLight = new THREE.DirectionalLight(0x88ccff, 1.5);
    rimLight.position.set(-5, 3, -5);
    scene.add(rimLight);

    // Fill light
    var fillLight = new THREE.DirectionalLight(0xffaa66, 1);
    fillLight.position.set(-3, 0, 3);
    scene.add(fillLight);

    // Top light
    var topLight = new THREE.DirectionalLight(0xffffff, 1);
    topLight.position.set(0, 5, 0);
    scene.add(topLight);

    setProgress(10);

    // Mesh reference for animation
    var mesh = null;
    var angle = 0;

    // Animation loop
    function render() {
      try {
        angle += CONFIG.ROTATION_SPEED;

        if (mesh && mesh.rotation) {
          mesh.rotation.y = angle;
          mesh.position.y = Math.sin(angle * 0.5) * CONFIG.BOB_AMOUNT;
        }

        renderer.render(scene, camera);
      } catch (e) {
        console.error('Render error:', e);
      }

      requestAnimationFrame(render);
    }

    // Start animation loop
    requestAnimationFrame(render);

    // Load helmet
    if (THREE.GLTFLoader) {
      var loader = new THREE.GLTFLoader();
      loader.load(CONFIG.HELMET_PATH, function(gltf) {
        var helmet = gltf.scene;

        // Calculate bounds
        var box = new THREE.Box3().setFromObject(helmet);
        var center = box.getCenter(new THREE.Vector3());
        var size = box.getSize(new THREE.Vector3());
        var maxSize = Math.max(size.x, size.y, size.z);

        // Create group for easier manipulation
        var helmetGroup = new THREE.Group();
        helmet.position.set(-center.x, -center.y, -center.z);
        helmetGroup.add(helmet);

        // Scale to fit
        if (maxSize > 0) {
          helmetGroup.scale.setScalar(1.5 / maxSize);
        }

        // Enhance materials
        helmet.traverse(function(child) {
          if (child.isMesh && child.material) {
            child.material.side = THREE.DoubleSide;
            child.material.needsUpdate = true;
          }
        });

        scene.add(helmetGroup);
        mesh = helmetGroup;
        setProgress(60);

      }, function(xhr) {
        if (xhr.total > 0) {
          setProgress(10 + (xhr.loaded / xhr.total) * 50);
        }
      }, function(err) {
        console.error('Helmet load error:', err);
      });
    }

    // Progress simulation
    var pInt = setInterval(function() {
      if (progress < 90) setProgress(progress + 0.5);
      else clearInterval(pInt);
    }, 50);

    // Complete on window load
    window.addEventListener('load', function() {
      var elapsed = Date.now() - startTime;
      setTimeout(complete, Math.max(0, CONFIG.MIN_LOAD_TIME - elapsed));
    });
  }

  // Start when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
