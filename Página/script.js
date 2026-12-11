/* Para Abril — navegación, decoraciones, sonido y juego de morse */
(() => {
  'use strict';

  /* ==========================================================
     CONFIGURACIÓN DEL JUEGO
     Cambiá la palabra secreta y el mensaje final acá.
     ========================================================== */
  const PALABRA_SECRETA = 'BRILLO';
  const MENSAJE_FINAL = 'Nunca dejes que nadie apague tu brillo.';
  const FIRMA = 'XOXO — Nay';

  const ALFABETO = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ';

  const MORSE = {
    A: '.-',    B: '-...',  C: '-.-.',  D: '-..',   E: '.',
    F: '..-.',  G: '--.',   H: '....',  I: '..',    J: '.---',
    K: '-.-',   L: '.-..',  M: '--',    N: '-.',    Ñ: '--.--',
    O: '---',   P: '.--.',  Q: '--.-',  R: '.-.',   S: '...',
    T: '-',     U: '..-',   V: '...-',  W: '.--',   X: '-..-',
    Y: '-.--',  Z: '--..'
  };

  const movimientoReducido = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Sonido ----------
     Todo se genera con Web Audio, sin archivos.
     Los efectos arrancan apagados. El botón "Escuchar" del morse
     siempre suena porque lo activa la persona directamente. */
  const Sonido = (() => {
    let ctx = null;
    let activo = false;

    function contexto() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function nota(frecuencia, inicio, duracion, volumen) {
      const t = ctx.currentTime + inicio;
      const osc = ctx.createOscillator();
      const ganancia = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(frecuencia, t);
      ganancia.gain.setValueAtTime(0.0001, t);
      ganancia.gain.exponentialRampToValueAtTime(volumen, t + 0.03);
      ganancia.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
      osc.connect(ganancia).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + duracion + 0.05);
    }

    // Ruido corto y filtrado, como papel
    function papel() {
      const largo = Math.floor(ctx.sampleRate * 0.25);
      const buffer = ctx.createBuffer(1, largo, ctx.sampleRate);
      const datos = buffer.getChannelData(0);
      for (let i = 0; i < largo; i++) {
        datos[i] = (Math.random() * 2 - 1) * (1 - i / largo);
      }
      const fuente = ctx.createBufferSource();
      const filtro = ctx.createBiquadFilter();
      const ganancia = ctx.createGain();
      fuente.buffer = buffer;
      filtro.type = 'bandpass';
      filtro.frequency.value = 1800;
      filtro.Q.value = 0.9;
      ganancia.gain.value = 0.14;
      fuente.connect(filtro).connect(ganancia).connect(ctx.destination);
      fuente.start();
    }

    return {
      alternar() {
        activo = !activo;
        if (activo && contexto()) nota(660, 0, 0.5, 0.05);
        return activo;
      },
      carpeta() {
        if (activo && contexto()) nota(523.25, 0, 0.7, 0.035);
      },
      papel() {
        if (activo && contexto()) papel();
      },
      acierto() {
        if (activo && contexto()) nota(880, 0, 0.14, 0.05);
      },
      error() {
        if (activo && contexto()) nota(196, 0, 0.26, 0.05);
      },
      final() {
        if (!activo || !contexto()) return;
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => nota(f, i * 0.16, 1.6, 0.05));
      },
      // Reproduce la palabra en morse. Siempre suena: lo pide la persona con el botón.
      morse(texto) {
        if (!contexto()) return;
        const punto = 0.09;
        const raya = 0.27;
        const entreSimbolos = 0.09;
        const entreLetras = 0.3;
        let t = 0.05;
        [...texto].forEach((letra) => {
          const codigo = MORSE[letra];
          if (!codigo) return;
          [...codigo].forEach((simbolo) => {
            const dur = simbolo === '.' ? punto : raya;
            nota(680, t, dur, 0.07);
            t += dur + entreSimbolos;
          });
          t += entreLetras - entreSimbolos;
        });
      }
    };
  })();

  /* ---------- Espirales decorativas de la portada ---------- */
  document.querySelectorAll('[data-espiral]').forEach((path) => {
    const a = Number(path.dataset.espiral);
    const vueltas = 2;
    const maximo = vueltas * 2 * Math.PI;
    let d = '';
    for (let t = 0; t <= maximo; t += 0.04) {
      const r = a * t;
      const x = 200 + r * Math.cos(t);
      const y = 200 + r * Math.sin(t);
      d += (d ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1) + ' ';
    }
    path.setAttribute('d', d);
  });

  /* ---------- Navegación entre pantallas ---------- */
  const pantallas = document.querySelectorAll('.pantalla');
  const btnVolver = document.getElementById('btnVolver');

  function irA(id) {
    const destino = document.getElementById(id);
    if (!destino) return;

    pantallas.forEach((p) => p.classList.toggle('is-active', p === destino));
    destino.scrollTop = 0;
    btnVolver.classList.toggle('is-visible', id !== 'portada' && id !== 'menu');

    const titulo = destino.querySelector('h1, h2');
    if (titulo) {
      titulo.setAttribute('tabindex', '-1');
      titulo.focus({ preventScroll: true });
    }
  }

  document.getElementById('btnSobre').addEventListener('click', () => {
    Sonido.papel();
    irA('menu');
  });

  btnVolver.addEventListener('click', () => irA('menu'));

  document.querySelectorAll('.carpeta').forEach((carpeta) => {
    carpeta.addEventListener('click', () => {
      Sonido.carpeta();
      carpeta.classList.add('is-pulsada');
      const retraso = movimientoReducido.matches ? 0 : 380;
      setTimeout(() => {
        carpeta.classList.remove('is-pulsada');
        irA(carpeta.dataset.destino);
      }, retraso);
    });
  });

  /* ---------- Botón de sonido ---------- */
  const btnSonido = document.getElementById('btnSonido');
  const textoSonido = document.getElementById('textoSonido');

  btnSonido.addEventListener('click', () => {
    const encendido = Sonido.alternar();
    btnSonido.setAttribute('aria-pressed', String(encendido));
    textoSonido.textContent = encendido ? 'Sonido activado' : 'Sonido apagado';
  });

  /* ==========================================================
     JUEGO DE MORSE
     ========================================================== */
  const letras = [...PALABRA_SECRETA.toUpperCase()];
  const erroresPorLetra = letras.map(() => 0);
  let posicion = 0;
  let terminado = false;

  const juego = document.getElementById('juego');
  const contenedorMorse = document.getElementById('morse');
  const contenedorSlots = document.getElementById('slots');
  const contenedorTeclado = document.getElementById('teclado');
  const contenedorClave = document.getElementById('clave');
  const estado = document.getElementById('estado');
  const btnClave = document.getElementById('btnClave');
  const btnEscuchar = document.getElementById('btnEscuchar');
  const revelado = document.getElementById('revelado');
  const capaLluvia = document.getElementById('lluvia');

  // Dibuja puntos y rayas como elementos, sin texto
  function simbolosHTML(codigo) {
    return [...codigo]
      .map((s) => (s === '.' ? '<span class="s s--punto"></span>' : '<span class="s s--raya"></span>'))
      .join('');
  }

  function construirJuego() {
    letras.forEach((letra, i) => {
      const li = document.createElement('li');
      li.className = 'morse__letra';
      li.setAttribute('aria-label', `Letra ${i + 1} en morse`);
      li.innerHTML = `<span class="simbolos">${simbolosHTML(MORSE[letra])}</span>`;
      contenedorMorse.appendChild(li);

      const casilla = document.createElement('span');
      casilla.className = 'slot';
      contenedorSlots.appendChild(casilla);
    });

    [...ALFABETO].forEach((letra) => {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'tecla';
      boton.dataset.letra = letra;
      boton.textContent = letra;
      boton.setAttribute('aria-label', `Letra ${letra}`);
      contenedorTeclado.appendChild(boton);
    });

    [...ALFABETO].forEach((letra) => {
      const celda = document.createElement('div');
      celda.className = 'clave__celda';
      celda.dataset.letra = letra;
      celda.innerHTML =
        `<span class="clave__letra">${letra}</span>` +
        `<span class="simbolos">${simbolosHTML(MORSE[letra])}</span>`;
      contenedorClave.appendChild(celda);
    });

    actualizar();
  }

  function actualizar() {
    document.querySelectorAll('.morse__letra').forEach((li, i) => {
      li.classList.toggle('is-resuelta', i < posicion);
      li.classList.toggle('is-actual', i === posicion && !terminado);
    });
    document.querySelectorAll('.slot').forEach((casilla, i) => {
      casilla.classList.toggle('is-actual', i === posicion && !terminado);
    });
  }

  function intentar(letraEscrita) {
    if (terminado) return;

    const letra = letraEscrita.toUpperCase();
    const esperada = letras[posicion];

    if (letra === esperada) {
      const casilla = document.querySelectorAll('.slot')[posicion];
      casilla.textContent = esperada;
      casilla.classList.add('is-lleno');
      Sonido.acierto();

      posicion += 1;
      estado.textContent = '';
      estado.classList.remove('is-error');

      if (posicion === letras.length) {
        completar();
      } else {
        actualizar();
      }
      return;
    }

    // Respuesta equivocada
    erroresPorLetra[posicion] += 1;
    Sonido.error();
    estado.textContent = 'Esa no es. Probá de nuevo.';
    estado.classList.add('is-error');

    const grupo = document.querySelectorAll('.morse__letra')[posicion];
    grupo.classList.remove('is-error');
    void grupo.offsetWidth; // reinicia la animación de sacudida
    grupo.classList.add('is-error');

    if (erroresPorLetra[posicion] >= 3) mostrarPista(esperada);
  }

  // Tras tres errores seguidos en la misma letra, se abre la clave y se resalta
  function mostrarPista(letra) {
    contenedorClave.hidden = false;
    btnClave.setAttribute('aria-expanded', 'true');
    btnClave.textContent = 'Ocultar clave morse';

    document.querySelectorAll('.clave__celda').forEach((celda) => {
      celda.classList.toggle('is-pista', celda.dataset.letra === letra);
    });

    estado.textContent = 'Pista: revisá la clave morse resaltada.';
    estado.classList.add('is-error');
  }

  function completar() {
    terminado = true;
    juego.classList.add('is-terminado');
    actualizar();
    estado.textContent = '';
    estado.classList.remove('is-error');

    setTimeout(() => {
      document.getElementById('palabraRevelada').textContent = PALABRA_SECRETA.toUpperCase();
      document.getElementById('mensajeFinal').textContent = MENSAJE_FINAL;
      document.getElementById('firmaFinal').textContent = FIRMA;
      revelado.classList.add('is-visible');
      revelado.scrollIntoView({
        behavior: movimientoReducido.matches ? 'auto' : 'smooth',
        block: 'center'
      });
      Sonido.final();
      lanzarLluvia();
    }, movimientoReducido.matches ? 300 : 900);
  }

  // Teclado en pantalla
  contenedorTeclado.addEventListener('click', (e) => {
    const boton = e.target.closest('.tecla');
    if (boton) intentar(boton.dataset.letra);
  });

  // Teclado físico, solo cuando el juego está visible
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('sorpresa').classList.contains('is-active')) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const tecla = e.key.toUpperCase();
    if (/^[A-ZÑ]$/.test(tecla)) intentar(tecla);
  });

  btnEscuchar.addEventListener('click', () => {
    Sonido.morse(PALABRA_SECRETA.toUpperCase());
  });

  btnClave.addEventListener('click', () => {
    contenedorClave.hidden = !contenedorClave.hidden;
    const abierta = !contenedorClave.hidden;
    btnClave.setAttribute('aria-expanded', String(abierta));
    btnClave.textContent = abierta ? 'Ocultar clave morse' : 'Ver clave morse';
  });

  construirJuego();

  /* ---------- Lluvia de corazones y flores ---------- */
  const CORAZON = '<svg viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
  const FLOR = '<svg viewBox="0 0 24 24"><circle cx="12" cy="6" r="4.2"/><circle cx="17.7" cy="10.2" r="4.2"/><circle cx="15.5" cy="17" r="4.2"/><circle cx="8.5" cy="17" r="4.2"/><circle cx="6.3" cy="10.2" r="4.2"/><circle class="centro" cx="12" cy="11.8" r="2.4"/></svg>';
  const COLORES = ['#6B5444', '#8A6B52', '#CDB89A', '#A8876A', '#D7A99A'];

  function lanzarLluvia() {
    if (movimientoReducido.matches) return;

    for (let i = 0; i < 48; i++) {
      const pieza = document.createElement('span');
      pieza.className = 'pieza';
      pieza.innerHTML = Math.random() < 0.55 ? CORAZON : FLOR;
      pieza.style.setProperty('--x', `${(Math.random() * 100).toFixed(1)}vw`);
      pieza.style.setProperty('--tam', `${(14 + Math.random() * 14).toFixed(0)}px`);
      pieza.style.setProperty('--dur', `${(3.8 + Math.random() * 3.2).toFixed(2)}s`);
      pieza.style.setProperty('--retraso', `${(Math.random() * 1.6).toFixed(2)}s`);
      pieza.style.setProperty('--deriva', `${(Math.random() * 120 - 60).toFixed(0)}px`);
      pieza.style.setProperty('--giro', `${(Math.random() * 540 - 270).toFixed(0)}deg`);
      pieza.style.setProperty('--color', COLORES[Math.floor(Math.random() * COLORES.length)]);
      pieza.addEventListener('animationend', () => pieza.remove());
      capaLluvia.appendChild(pieza);
    }
  }
})();
