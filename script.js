/* ==========================================================================
   Surprise Birthday Website for Akansha - Logic & Animations
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // --- State Variables ---
    let activePage = 1;
    let musicPlaying = false;
    let audioContext = null;
    let synthInterval = null;
    let micStream = null;
    let micAnalyser = null;
    let micDataArray = null;
    let micDetectionActive = false;
    let isCandleExtinguished = false;

    // --- DOM Elements ---
    const loadingScreen = document.getElementById('loading-screen');
    const musicToggleBtn = document.getElementById('music-toggle');
    const musicIcon = musicToggleBtn.querySelector('.music-icon');
    const musicText = musicToggleBtn.querySelector('.music-text');
    
    // Page Elements
    const page1 = document.getElementById('page-1');
    const page2 = document.getElementById('page-2');
    const page3 = document.getElementById('page-3');
    const page4 = document.getElementById('page-4');
    
    // Page 1: Password
    const passwordField = document.getElementById('password-field');
    const unlockBtn = document.getElementById('unlock-btn');
    const errorMessage = document.getElementById('error-message');
    const passwordCard = document.querySelector('.password-card');

    // Page 2: Cake
    const cakeInteractiveArea = document.getElementById('cake-interactive-area');
    const flames = document.querySelectorAll('.flame');
    const smokes = document.querySelectorAll('.smoke');
    const cakePromptText = document.getElementById('cake-prompt-text');
    const micStatusContainer = document.getElementById('mic-status-container');
    const cakeSuccessContainer = document.getElementById('cake-success-container');
    const nextPage2Btn = document.getElementById('next-page-2-btn');

    // Page 3: Letter
    const envelope = document.getElementById('envelope');
    const nextPage3Btn = document.getElementById('next-page-3-btn');

    // Page 4: Gallery
    const slides = document.querySelectorAll('.gallery-slide');
    const prevSlideBtn = document.getElementById('prev-slide');
    const nextSlideBtn = document.getElementById('next-slide');
    let currentSlideIndex = 0;

    // Canvases
    const glitterCanvas = document.getElementById('glitter-canvas');
    const fireworksCanvas = document.getElementById('fireworks-canvas');

    // ==========================================================================
    // 0. Loading Screen Initialization
    // ==========================================================================
    window.addEventListener('load', () => {
        setTimeout(() => {
            loadingScreen.classList.add('fade-out');
            setTimeout(() => {
                loadingScreen.style.display = 'none';
                transitionToPage(1);
            }, 1500);
        }, 2000); // Keep loading screen visible for 2 seconds
    });

    // ==========================================================================
    // 1. Particle Canvas System (Glitter Sparkles)
    // ==========================================================================
    const glCtx = glitterCanvas.getContext('2d');
    let sparkles = [];
    const maxSparkles = 65;

    function resizeGlitterCanvas() {
        glitterCanvas.width = window.innerWidth;
        glitterCanvas.height = window.innerHeight;
    }
    resizeGlitterCanvas();
    window.addEventListener('resize', resizeGlitterCanvas);

    class Sparkle {
        constructor(x, y, isInteractive = false) {
            this.x = x || Math.random() * glitterCanvas.width;
            this.y = y || Math.random() * glitterCanvas.height;
            this.size = Math.random() * 3.5 + 1;
            this.speedX = (Math.random() - 0.5) * 0.6;
            this.speedY = -Math.random() * 0.8 - 0.2;
            this.alpha = Math.random() * 0.6 + 0.4;
            this.decay = Math.random() * 0.01 + 0.005;
            this.color = `hsla(${Math.random() * 15 + 43}, 90%, ${Math.random() * 20 + 70}%, `; // Golden tones
            this.isInteractive = isInteractive;
        }

        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            this.alpha -= this.decay;
            if (this.isInteractive) {
                this.speedY += 0.005; // Fall slowly instead of rising
            }
        }

        draw() {
            glCtx.save();
            glCtx.shadowBlur = 10;
            glCtx.shadowColor = 'rgba(212, 175, 55, 0.6)';
            glCtx.fillStyle = this.color + this.alpha + ')';
            glCtx.beginPath();
            // Draw a diamond star shape
            glCtx.moveTo(this.x, this.y - this.size);
            glCtx.lineTo(this.x + this.size/2, this.y);
            glCtx.lineTo(this.x, this.y + this.size);
            glCtx.lineTo(this.x - this.size/2, this.y);
            glCtx.closePath();
            glCtx.fill();
            glCtx.restore();
        }
    }

    function initSparkles() {
        for (let i = 0; i < maxSparkles; i++) {
            sparkles.push(new Sparkle());
        }
    }
    initSparkles();

    // Spawn sparks on cursor/touch move
    function handleSparkleTrigger(e) {
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        for (let i = 0; i < 3; i++) {
            sparkles.push(new Sparkle(clientX, clientY, true));
        }
    }
    window.addEventListener('mousemove', handleSparkleTrigger);
    window.addEventListener('touchmove', handleSparkleTrigger);

    function animateSparkles() {
        glCtx.clearRect(0, 0, glitterCanvas.width, glitterCanvas.height);
        
        // Update & Draw existing sparkles
        for (let i = sparkles.length - 1; i >= 0; i--) {
            sparkles[i].update();
            sparkles[i].draw();
            if (sparkles[i].alpha <= 0) {
                sparkles.splice(i, 1);
                // Maintain ambient counts
                if (sparkles.filter(s => !s.isInteractive).length < maxSparkles) {
                    sparkles.push(new Sparkle());
                }
            }
        }
        requestAnimationFrame(animateSparkles);
    }
    animateSparkles();

    // ==========================================================================
    // 2. Fireworks System (Page 2 & Page 4 Backgrounds)
    // ==========================================================================
    const fwCtx = fireworksCanvas.getContext('2d');
    let fireworks = [];
    let fireworkParticles = [];
    let fireworkActive = false;
    let fireworkIntensity = 1.0; // Escalates after candle is blown

    function resizeFireworksCanvas() {
        fireworksCanvas.width = window.innerWidth;
        fireworksCanvas.height = window.innerHeight;
    }
    resizeFireworksCanvas();
    window.addEventListener('resize', resizeFireworksCanvas);

    class Firework {
        constructor() {
            this.x = Math.random() * fireworksCanvas.width;
            this.y = fireworksCanvas.height;
            this.targetY = Math.random() * (fireworksCanvas.height * 0.5) + 50;
            this.speed = Math.random() * 4 + 4;
            this.angle = Math.atan2(this.targetY - this.y, 0);
            this.color = `hsl(${Math.random() * 360}, 100%, 75%)`;
            this.radius = 2.5;
        }

        update() {
            this.y -= this.speed;
            if (this.y <= this.targetY) {
                explodeFirework(this.x, this.targetY, this.color);
                return false;
            }
            return true;
        }

        draw() {
            fwCtx.fillStyle = this.color;
            fwCtx.beginPath();
            fwCtx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            fwCtx.fill();
        }
    }

    class FireworkParticle {
        constructor(x, y, color) {
            this.x = x;
            this.y = y;
            this.color = color;
            this.angle = Math.random() * Math.PI * 2;
            this.speed = Math.random() * 4 + 1;
            this.friction = 0.96;
            this.gravity = 0.08;
            this.alpha = 1;
            this.decay = Math.random() * 0.015 + 0.008;
            this.radius = Math.random() * 2 + 1;
        }

        update() {
            this.speed *= this.friction;
            this.x += Math.cos(this.angle) * this.speed;
            this.y += Math.sin(this.angle) * this.speed + this.gravity;
            this.alpha -= this.decay;
            return this.alpha > 0;
        }

        draw() {
            fwCtx.save();
            fwCtx.globalAlpha = this.alpha;
            fwCtx.fillStyle = this.color;
            fwCtx.shadowBlur = 6;
            fwCtx.shadowColor = this.color;
            fwCtx.beginPath();
            fwCtx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            fwCtx.fill();
            fwCtx.restore();
        }
    }

    function explodeFirework(x, y, color) {
        const count = 45 * fireworkIntensity;
        for (let i = 0; i < count; i++) {
            fireworkParticles.push(new FireworkParticle(x, y, color));
        }
    }

    function animateFireworks() {
        fwCtx.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
        
        if (fireworkActive) {
            // Launch fireworks randomly based on intensity
            if (Math.random() < 0.02 * fireworkIntensity) {
                fireworks.push(new Firework());
            }

            // Update & Draw fireworks
            for (let i = fireworks.length - 1; i >= 0; i--) {
                if (!fireworks[i].update()) {
                    fireworks.splice(i, 1);
                } else {
                    fireworks[i].draw();
                }
            }

            // Update & Draw firework particles
            for (let i = fireworkParticles.length - 1; i >= 0; i--) {
                if (!fireworkParticles[i].update()) {
                    fireworkParticles.splice(i, 1);
                } else {
                    fireworkParticles[i].draw();
                }
            }
        }
        requestAnimationFrame(animateFireworks);
    }
    animateFireworks();

    // ==========================================================================
    // 3. Balloons & Hearts Generators
    // ==========================================================================
    function createBalloon() {
        const balloonContainer = document.getElementById('balloon-container');
        const balloon = document.createElement('div');
        const sizes = ['sm', 'md', 'lg'];
        const size = sizes[Math.floor(Math.random() * 3)];
        
        balloon.classList.add('balloon', `balloon-${size}`);
        
        // Randomize placement, timing, and sway
        const posX = Math.random() * 95; // percent
        const duration = Math.random() * 10 + 12; // 12s - 22s
        const delay = Math.random() * 2;
        
        balloon.style.left = `${posX}%`;
        balloon.style.animationDuration = `${duration}s`;
        balloon.style.animationDelay = `${delay}s`;
        
        // Add metallic string
        const string = document.createElement('div');
        string.classList.add('balloon-string');
        balloon.appendChild(string);
        
        balloonContainer.appendChild(balloon);
        
        // Remove from DOM when animation ends
        balloon.addEventListener('animationend', () => {
            balloon.remove();
        });
    }

    // Continuously generate balloons
    setInterval(() => {
        // Limit total balloons to save memory
        if (document.querySelectorAll('.balloon').length < 15) {
            createBalloon();
        }
    }, 2000);

    function createHeart() {
        const container = document.getElementById('hearts-container');
        const heart = document.createElement('span');
        heart.classList.add('floating-heart');
        heart.innerHTML = Math.random() > 0.5 ? '❤️' : '💖';
        
        const posX = Math.random() * 95;
        const duration = Math.random() * 5 + 6; // 6s - 11s
        const scale = Math.random() * 0.6 + 0.6;
        
        heart.style.left = `${posX}%`;
        heart.style.animationDuration = `${duration}s`;
        heart.style.transform = `scale(${scale})`;
        
        container.appendChild(heart);
        
        heart.addEventListener('animationend', () => {
            heart.remove();
        });
    }

    let heartInterval = null;
    function startHeartsSpawning() {
        if (!heartInterval) {
            heartInterval = setInterval(() => {
                if (document.querySelectorAll('.floating-heart').length < 25) {
                    createHeart();
                }
            }, 1200);
        }
    }

    function stopHeartsSpawning() {
        if (heartInterval) {
            clearInterval(heartInterval);
            heartInterval = null;
        }
    }

    // ==========================================================================
    // 4. Custom Web Audio API Synthesizer (Dream Box & String Pad)
    // ==========================================================================
    function initAudioContext() {
        if (audioContext) return;
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioContext = new AudioContextClass();
    }

    // Generates a beautiful romantic ambient synth box
    function startSurpriseMusic() {
        initAudioContext();
        if (synthInterval) clearInterval(synthInterval);
        
        musicPlaying = true;
        musicToggleBtn.classList.remove('muted');
        musicIcon.textContent = '🎵';
        musicText.textContent = 'Music On';

        // Loop a warm emotional chord progression
        // Progression: Fmaj7 -> Dm9 -> Bbmaj9 -> C9sus4 -> C7
        const progressions = [
            [174.61, 220.00, 261.63, 329.63], // Fmaj7 (F3, A3, C4, E4)
            [146.83, 174.61, 220.00, 261.63, 293.66], // Dm9 (D3, F3, A3, C4, E4)
            [116.54, 146.83, 174.61, 220.00, 261.63], // Bbmaj9 (Bb2, D3, F3, A3, C4)
            [130.81, 164.81, 196.00, 246.94]  // C9sus/C7 variant (C3, E3, G3, B3)
        ];
        
        let chordIdx = 0;
        
        function playAmbientPad(notes) {
            if (!musicPlaying) return;
            const now = audioContext.currentTime;
            
            // Base gain node to blend chords
            const masterGain = audioContext.createGain();
            masterGain.gain.setValueAtTime(0.08, now); // Soft volume
            masterGain.gain.linearRampToValueAtTime(0.08, now);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + 4.8);
            
            // Simple Delay/Echo effect node
            const delay = audioContext.createDelay();
            delay.delayTime.value = 0.4;
            const delayGain = audioContext.createGain();
            delayGain.gain.value = 0.35; // feedback volume
            
            delay.connect(delayGain);
            delayGain.connect(delay); // feedback loop
            masterGain.connect(delay);
            
            // Connect nodes
            masterGain.connect(audioContext.destination);
            delay.connect(audioContext.destination);

            // Play notes together with soft attack envelope (Strings Pad style)
            notes.forEach((freq, idx) => {
                const osc = audioContext.createOscillator();
                const filter = audioContext.createBiquadFilter();
                const gain = audioContext.createGain();
                
                // Triangle wave yields a beautiful soft flute/string sound
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, now);
                
                // Slow LFO for romantic vibrato
                const lfo = audioContext.createOscillator();
                const lfoGain = audioContext.createGain();
                lfo.frequency.value = 3.5; // Speed of vibrato (Hz)
                lfoGain.gain.value = freq * 0.008; // Depth of vibrato
                lfo.connect(lfoGain);
                lfoGain.connect(osc.frequency);
                
                // Slow lowpass filter opening
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(400, now);
                filter.frequency.exponentialRampToValueAtTime(1200, now + 1.5);
                
                // Volume Envelope
                gain.gain.setValueAtTime(0, now);
                gain.gain.linearRampToValueAtTime(0.2, now + 1.5); // 1.5s Attack
                gain.gain.exponentialRampToValueAtTime(0.001, now + 4.5); // Release
                
                osc.connect(filter);
                filter.connect(gain);
                gain.connect(masterGain);
                
                lfo.start(now);
                osc.start(now);
                
                osc.stop(now + 4.8);
                lfo.stop(now + 4.8);
            });
            
            // Occasional magical high bell/chime melody notes arpeggiated
            setTimeout(() => {
                if (!musicPlaying) return;
                const bellNow = audioContext.currentTime;
                const randomNote = notes[Math.floor(Math.random() * notes.length)] * 2; // Octave higher
                
                const osc = audioContext.createOscillator();
                const gain = audioContext.createGain();
                
                osc.type = 'sine'; // Pure bell tone
                osc.frequency.setValueAtTime(randomNote, bellNow);
                
                gain.gain.setValueAtTime(0, bellNow);
                gain.gain.linearRampToValueAtTime(0.12, bellNow + 0.1);
                gain.gain.exponentialRampToValueAtTime(0.001, bellNow + 2.0); // Ring decay
                
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(bellNow);
                osc.stop(bellNow + 2.2);
            }, 1500 + Math.random() * 1000);
        }

        // Run ambient music loop
        playAmbientPad(progressions[chordIdx]);
        synthInterval = setInterval(() => {
            chordIdx = (chordIdx + 1) % progressions.length;
            playAmbientPad(progressions[chordIdx]);
        }, 5000);
    }

    function stopSurpriseMusic() {
        musicPlaying = false;
        musicToggleBtn.classList.add('muted');
        musicIcon.textContent = '🔇';
        musicText.textContent = 'Music Off';
        if (synthInterval) {
            clearInterval(synthInterval);
            synthInterval = null;
        }
    }

    // Play magical chimes synthesizer for wish granting and card transitions
    function playMagicalChime() {
        if (!audioContext) return;
        const now = audioContext.currentTime;
        const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50]; // Pentatonic chime ascent C5 - C6
        
        notes.forEach((freq, idx) => {
            const timeOffset = now + idx * 0.12;
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, timeOffset);
            
            gain.gain.setValueAtTime(0, timeOffset);
            gain.gain.linearRampToValueAtTime(0.18, timeOffset + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, timeOffset + 1.2);
            
            osc.connect(gain);
            gain.connect(audioContext.destination);
            
            osc.start(timeOffset);
            osc.stop(timeOffset + 1.3);
        });
    }

    // Connect floating music toggle control button
    musicToggleBtn.addEventListener('click', () => {
        if (musicPlaying) {
            stopSurpriseMusic();
        } else {
            initAudioContext();
            if (audioContext.state === 'suspended') {
                audioContext.resume();
            }
            startSurpriseMusic();
        }
    });

    // ==========================================================================
    // 5. Page 1: Password Gate Screen
    // ==========================================================================
    function checkPassword() {
        const passwordInput = passwordField.value.trim().toLowerCase();
        if (passwordInput === 'beautiful girl') {
            errorMessage.classList.add('hidden');
            passwordCard.classList.remove('error-shake');
            
            // Success audio feedback
            initAudioContext();
            if (audioContext && audioContext.state === 'suspended') {
                audioContext.resume();
            }
            playMagicalChime();
            setTimeout(startSurpriseMusic, 800);

            transitionToPage(2);
        } else {
            errorMessage.classList.remove('hidden');
            // Trigger CSS Shake class
            passwordCard.classList.add('error-shake');
            setTimeout(() => {
                passwordCard.classList.remove('error-shake');
            }, 600);
        }
    }

    unlockBtn.addEventListener('click', checkPassword);
    passwordField.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') checkPassword();
    });

    // Add visual css styles for error-shake on fly
    const shakeStyle = document.createElement('style');
    shakeStyle.innerHTML = `
        .error-shake {
            animation: shake 0.5s ease-in-out;
            border-color: #d9383a !important;
            box-shadow: 0 15px 35px rgba(217, 56, 58, 0.15), 0 0 15px rgba(217, 56, 58, 0.25) !important;
        }
    `;
    document.head.appendChild(shakeStyle);

    // ==========================================================================
    // 6. Page 2: Birthday Cake & Microphone blowing
    // ==========================================================================
    function startMicrophoneBlowDetection() {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            // Browser doesn't support mic detection
            setupCakeManualClickFallback();
            return;
        }

        navigator.mediaDevices.getUserMedia({ audio: true })
            .then(stream => {
                micStream = stream;
                initAudioContext();
                
                const source = audioContext.createMediaStreamSource(stream);
                micAnalyser = audioContext.createAnalyser();
                micAnalyser.fftSize = 256;
                source.connect(micAnalyser);
                
                const bufferLength = micAnalyser.frequencyBinCount;
                micDataArray = new Uint8Array(bufferLength);
                
                micDetectionActive = true;
                isCandleExtinguished = false;
                micStatusContainer.classList.remove('hidden');
                
                listenForBlowing();
            })
            .catch(err => {
                console.warn('Microphone access denied or unavailable: ', err);
                setupCakeManualClickFallback();
            });
    }

    let consecutiveBlowTime = 0;
    const blowThreshold = 55; // mic input decibels relative threshold
    
    function listenForBlowing() {
        if (!micDetectionActive || isCandleExtinguished) return;
        
        micAnalyser.getByteFrequencyData(micDataArray);
        
        // Sum up lower frequencies representing blow/breath noise (up to ~250Hz)
        let lowFreqSum = 0;
        const maxIndex = Math.min(10, micDataArray.length); // first 10 bins represent bass
        for (let i = 0; i < maxIndex; i++) {
            lowFreqSum += micDataArray[i];
        }
        const averageLowFreq = lowFreqSum / maxIndex;

        if (averageLowFreq > blowThreshold) {
            // Blow detected!
            consecutiveBlowTime += 1;
            
            // Add heavy flicker styling
            flames.forEach(flame => {
                flame.classList.add('flickering-heavy');
            });
            
            // After ~1.5s of cumulative blowing, trigger extinguishing sequence
            if (consecutiveBlowTime > 15) { 
                triggerCandlesExtinguished();
            }
        } else {
            // Restoring gentle flickering
            consecutiveBlowTime = Math.max(0, consecutiveBlowTime - 2);
            flames.forEach(flame => {
                flame.classList.remove('flickering-heavy');
            });
        }
        
        requestAnimationFrame(listenForBlowing);
    }

    function setupCakeManualClickFallback() {
        micStatusContainer.classList.add('hidden');
        cakePromptText.textContent = "Blow the candle (or tap the cake) and make a wish ✨";
        
        // Allow user to trigger it by clicking the cake
        cakeInteractiveArea.addEventListener('click', () => {
            if (isCandleExtinguished) return;
            
            // Flickering start
            flames.forEach(flame => {
                flame.classList.add('flickering-heavy');
            });
            
            // Wait 1.5 seconds, then extinguish
            setTimeout(() => {
                triggerCandlesExtinguished();
            }, 1500);
        });
    }

    function triggerCandlesExtinguished() {
        isCandleExtinguished = true;
        micDetectionActive = false;
        
        // Stop Mic Stream to save resources
        if (micStream) {
            micStream.getTracks().forEach(track => track.stop());
            micStream = null;
        }
        micStatusContainer.classList.add('hidden');
        cakePromptText.textContent = "Wishing... ✨";

        // Step-by-step slow extinguish animation over 1.5 seconds
        flames.forEach((flame, index) => {
            setTimeout(() => {
                flame.classList.add('extinguished');
                flame.classList.remove('flickering-heavy');
                
                // Smoke rising effect
                const smoke = smokes[index];
                if (smoke) smoke.classList.add('puff');
            }, index * 250); // Extinguish one by one for realism
        });

        // After all candles go out, launch celebrations!
        setTimeout(() => {
            // Fireworks boost
            fireworkActive = true;
            fireworkIntensity = 2.5; // Bigger and more intense fireworks
            
            // Confetti Blast
            triggerConfettiExplosion();
            
            // Play magical bells & chime sounds
            playMagicalChime();
            
            // Show Granted UI
            cakePromptText.style.display = 'none';
            cakeSuccessContainer.classList.remove('hidden');
        }, 1800);
    }

    // Confetti generator using standard Javascript canvas elements dynamically
    function triggerConfettiExplosion() {
        const count = 120;
        const colors = ['#FFD6E7', '#FF8DA1', '#FFD452', '#FFEBA3', '#FFFDF9', '#D4AF37'];
        
        for (let i = 0; i < count; i++) {
            const confetti = document.createElement('div');
            confetti.style.position = 'absolute';
            confetti.style.width = `${Math.random() * 8 + 5}px`;
            confetti.style.height = `${Math.random() * 8 + 5}px`;
            confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
            confetti.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
            confetti.style.zIndex = '15';
            
            // Initial positioning centered around the cake
            const rect = cakeInteractiveArea.getBoundingClientRect();
            const startX = rect.left + rect.width / 2;
            const startY = rect.top + rect.height / 3;
            
            confetti.style.left = `${startX}px`;
            confetti.style.top = `${startY}px`;
            
            document.body.appendChild(confetti);
            
            // Calculate random physics vectors
            const angle = Math.random() * Math.PI * 2;
            const velocity = Math.random() * 8 + 6;
            let vx = Math.cos(angle) * velocity;
            let vy = Math.sin(angle) * velocity - 4; // upward bias
            let cx = startX;
            let cy = startY;
            let alpha = 1;
            let rotation = Math.random() * 360;
            const rotSpeed = (Math.random() - 0.5) * 10;
            
            function updateConfetti() {
                vy += 0.25; // gravity
                vx *= 0.98; // air resistance
                cx += vx;
                cy += vy;
                alpha -= 0.01;
                rotation += rotSpeed;
                
                confetti.style.left = `${cx}px`;
                confetti.style.top = `${cy}px`;
                confetti.style.transform = `rotate(${rotation}deg)`;
                confetti.style.opacity = alpha;
                
                if (alpha > 0) {
                    requestAnimationFrame(updateConfetti);
                } else {
                    confetti.remove();
                }
            }
            requestAnimationFrame(updateConfetti);
        }
    }

    nextPage2Btn.addEventListener('click', () => {
        playMagicalChime();
        transitionToPage(3);
    });

    // ==========================================================================
    // 7. Page 3: Envelope Opening & Letter Unfolding
    // ==========================================================================
    envelope.addEventListener('click', () => {
        if (!envelope.classList.contains('open')) {
            envelope.classList.add('open');
            playMagicalChime();
            
            // Reveal Next Button after letter finishes rising
            setTimeout(() => {
                nextPage3Btn.classList.remove('hidden');
                nextPage3Btn.classList.add('fade');
            }, 1800);
        }
    });

    nextPage3Btn.addEventListener('click', () => {
        playMagicalChime();
        transitionToPage(4);
    });

    // ==========================================================================
    // 8. Page 4: Photo Gallery Slideshow
    // ==========================================================================
    function showSlide(index) {
        slides.forEach(slide => slide.classList.remove('show'));
        
        // Boundaries
        if (index >= slides.length) currentSlideIndex = 0;
        else if (index < 0) currentSlideIndex = slides.length - 1;
        else currentSlideIndex = index;
        
        slides[currentSlideIndex].classList.add('show');
    }
    showSlide(0); // Initial

    prevSlideBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showSlide(currentSlideIndex - 1);
        playMagicalChime();
    });

    nextSlideBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        showSlide(currentSlideIndex + 1);
        playMagicalChime();
    });

    // ==========================================================================
    // 9. Full-Page Transition Controller
    // ==========================================================================
    function transitionToPage(pageNum) {
        activePage = pageNum;
        
        // Hide all pages first
        page1.classList.add('hidden');
        page2.classList.add('hidden');
        page3.classList.add('hidden');
        page4.classList.add('hidden');
        
        // Stop hearts and disable active fireworks backgrounds by default
        stopHeartsSpawning();
        fireworkActive = false;
        
        setTimeout(() => {
            if (pageNum === 1) {
                page1.classList.remove('hidden');
                passwordField.focus();
            } else if (pageNum === 2) {
                page2.classList.remove('hidden');
                fireworkActive = true;
                fireworkIntensity = 1.0; // Moderate background fireworks pre-blow
                setTimeout(startMicrophoneBlowDetection, 1000);
            } else if (pageNum === 3) {
                page3.classList.remove('hidden');
            } else if (pageNum === 4) {
                page4.classList.remove('hidden');
                fireworkActive = true;
                fireworkIntensity = 1.8; // Beautiful constant background show
                startHeartsSpawning();
            }
        }, 600);
    }
});
