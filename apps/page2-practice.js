/* Picture-led follow-up games for the existing A/B Page 2 players. */
(() => {
  'use strict';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  const coordinates = point => `--x:${point.x}%;--y:${point.y}%`;
  const at = (point, rect) => ({ x: rect.left + point.x * rect.width / 100, y: rect.top + point.y * rect.height / 100 });
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  function pathHits(start, end, point, radius) {
    const dx = end.x - start.x, dy = end.y - start.y;
    const travel = dx * dx + dy * dy;
    const ratio = travel
      ? Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / travel))
      : 0;
    return distance(point, { x: start.x + dx * ratio, y: start.y + dy * ratio }) <= radius;
  }

  function mount({ root, entry, items, games, level, resolve, say, mute, pauseVideo, watchVideo }) {
    const gameFor = item => games.find(game => game.caption === (item.caption || item.label));
    const activityButton = entry.querySelector('[data-p2-open]');
    const status = entry.querySelector('[data-p2-ready]');
    const dialog = document.createElement('dialog');
    dialog.className = 'm10-p2-dialog';
    dialog.dataset.level = level;
    dialog.setAttribute('aria-labelledby', 'm10-p2-title');
    dialog.innerHTML = `
      <header class="p2-header">
        <div><p class="p2-kicker">Watch &amp; Play</p><h2 id="m10-p2-title"></h2></div>
        <button type="button" class="p2-close" data-p2-close aria-label="Close activity">×</button>
      </header>
      <div class="p2-activity">
        <div class="p2-guidance">
          <p class="p2-prompt" id="m10-p2-prompt"></p>
          <button type="button" class="p2-listen" data-p2-listen aria-label="Listen to the instruction">🔊 Listen</button>
        </div>
        <div class="p2-progress" aria-live="polite"></div>
        <div class="p2-board" role="group" aria-describedby="m10-p2-prompt">
          <img draggable="false" class="p2-backdrop" alt="" hidden>
          <img draggable="false" class="p2-scene" alt="">
          <div class="p2-layer"></div>
          <button type="button" class="p2-photo-viewer" aria-label="Close enlarged photo" hidden>
            <span class="p2-photo-crop"><img draggable="false" alt=""></span>
            <span class="p2-photo-close" aria-hidden="true">×</span>
          </button>
        </div>
        <div class="p2-choices"></div>
        <p class="p2-feedback" role="status"></p>
        <div class="p2-result" hidden>
          <strong>Great job!</strong>
          <span data-p2-answer></span>
          <button type="button" class="p2-listen" data-p2-hear-answer>🔊 Hear it again</button>
        </div>
      </div>
      <footer class="p2-footer">
        <button type="button" data-p2-retry>↻ Try again</button>
        <button type="button" data-p2-watch>▶ Watch video</button>
      </footer>`;
    root.append(dialog);
    const query = selector => dialog.querySelector(selector);
    const title = query('#m10-p2-title'), prompt = query('.p2-prompt');
    const board = query('.p2-board'), picture = query('.p2-scene'), layer = query('.p2-layer');
    const backdrop = query('.p2-backdrop');
    const photoViewer = query('.p2-photo-viewer'), enlargedPhoto = photoViewer.querySelector('img');
    const choiceTray = query('.p2-choices'), feedback = query('.p2-feedback');
    const progress = query('.p2-progress'), result = query('.p2-result');
    const readyAudio = new Audio();
    readyAudio.preload = 'none';
    const finishSet = new Set();
    let selected = items[0], game = gameFor(selected), stepIndex = 0, checkpoints = 0;
    let placements = [], timer = null, pointer = null, armed = false, settled = false, moved = false;
    let photoTrigger = null;

    const step = () => game.steps[stepIndex];
    const stageScene = () => step().scene || game.scene;
    const stepPrompt = () => (armed && step().dropPrompt) || step().prompt;
    const answer = () => selected.caption || selected.label;
    const label = item => escape(item.label);
    const sprite = item => item?.art?.includes('/items/');
    const spriteClass = item => sprite(item) ? ' p2-sprite' : '';
    function media(item, decorative = false) {
      return `<img draggable="false" src="${escape(resolve(item.art))}" alt="${decorative ? '' : label(item)}">`;
    }
    const marker = (point, data, extra = '', contents = '<span aria-hidden="true"></span>') =>
      `<button type="button" class="p2-marker ${extra}" style="${coordinates(point)}" ${data} aria-label="${label(point)}">${contents}</button>`;

    function setFeedback(message = '', flavor = '') {
      feedback.textContent = message;
      feedback.dataset.kind = flavor;
    }

    function stopSound() {
      readyAudio.pause();
      mute();
    }

    function setArmed(value) {
      armed = value;
      board.classList.toggle('is-armed', armed);
      layer.querySelector('[data-p2-piece]')?.setAttribute('aria-pressed', String(armed));
      if (result.hidden && step()?.dropPrompt) prompt.textContent = stepPrompt();
    }

    function resetGesture() {
      if (pointer && step().piece && !settled) {
        pointer.source.style.setProperty('--x', step().piece.x + '%');
        pointer.source.style.setProperty('--y', step().piece.y + '%');
      }
      if (pointer && board.hasPointerCapture(pointer.id)) board.releasePointerCapture(pointer.id);
      pointer = null;
      board.classList.remove('is-dragging');
      setArmed(false);
    }

    function clear() {
      clearTimeout(timer);
      timer = null;
      closePhoto(false);
      resetGesture();
      stopSound();
    }

    function updateProgress() {
      const badge = game.steps[0].effect === 'badge';
      const earned = result.hidden ? stepIndex : game.steps.length;
      progress.innerHTML = `<span class="p2-progress-dots" aria-hidden="true">${game.steps.map((_, index) =>
        `<i class="${index < earned ? 'is-earned' : index === stepIndex ? 'is-next' : ''} ${badge ? 'p2-badge-slot' : ''}">${badge && index < earned ? media(game.steps[index].choices[game.steps[index].answer], true) : ''}</i>`).join('')}</span>
        <span>${result.hidden ? `${stepIndex + 1} / ${game.steps.length}` : 'Complete'}</span>`;
    }

    function scene(src) {
      const mapFrame = game.mapBackdrop;
      backdrop.hidden = !mapFrame;
      board.classList.toggle('has-map-frame', Boolean(mapFrame));
      if (mapFrame) {
        const backdropUrl = resolve(game.mapBackdrop);
        if (backdrop.src !== backdropUrl) backdrop.src = backdropUrl;
      }
      const url = resolve(src);
      if (picture.src !== url) picture.src = url;
      picture.alt = game.title + ' scene';
    }

    function drawTrail() {
      const current = step();
      const route = current.stops;
      const points = route.map(point => `${point.x},${point.y}`).join(' ');
      const earned = route.slice(0, checkpoints).map(point => `${point.x},${point.y}`).join(' ');
      const next = route[checkpoints];
      layer.innerHTML = `<svg class="p2-trail" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline class="p2-trail-guide" points="${points}"></polyline>
        <polyline class="p2-trail-earned" points="${earned}"></polyline>
      </svg>${route.slice(0, checkpoints).map(point => `<span class="p2-trail-step" style="${coordinates(point)}" aria-hidden="true">✓</span>`).join('')}
      ${next ? marker(next, 'data-p2-step', 'p2-trail-next' + spriteClass(current), media(current, true)) : ''}
      <span class="p2-trail-cursor" aria-hidden="true">${media(current, true)}</span>`;
    }

    function photoCrop(point, zoom) {
      const origin = position => Math.max(0, Math.min(100, (position * zoom - 50) / (zoom - 1)));
      return `--photo-zoom:${zoom};--photo-x:${origin(point.x)}%;--photo-y:${origin(point.y)}%`;
    }

    function marks() {
      return placements.map(({ point, piece, effect, scene, snapshot }, index) => {
        if (scene !== stageScene()) return '';
        if (snapshot) {
          return `<button type="button" class="p2-placed p2-snapshot" data-p2-photo="${index}" aria-label="Enlarge photo of ${label(point)}" style="${coordinates(point)};${photoCrop(point, snapshot)}"><span class="p2-photo-crop">${media(piece, true)}</span></button>`;
        }
        return `<span class="p2-placed${spriteClass(piece)}" data-effect="${escape(effect)}" style="${coordinates(point)}" aria-hidden="true">${piece ? media(piece, true) : '✓'}</span>`;
      }).join('');
    }

    function openPhoto(button) {
      if (timer !== null || pointer) return;
      const photo = placements[Number(button.dataset.p2Photo)];
      if (!photo?.snapshot || photo.scene !== stageScene()) return;
      photoTrigger = button;
      enlargedPhoto.src = resolve(photo.piece.art);
      photoViewer.setAttribute('aria-label', 'Close enlarged photo of ' + photo.point.label);
      photoViewer.setAttribute('style', photoCrop(photo.point, photo.snapshot));
      photoViewer.hidden = false;
      layer.inert = true;
      choiceTray.inert = true;
      photoViewer.focus({ preventScroll: true });
    }

    function closePhoto(restoreFocus = true) {
      if (photoViewer.hidden) return;
      photoViewer.hidden = true;
      layer.inert = false;
      choiceTray.inert = false;
      if (restoreFocus) photoTrigger?.focus({ preventScroll: true });
      photoTrigger = null;
    }

    function decorations(current) {
      return (current.decorations || []).map(item =>
        `<span class="p2-decoration" style="${coordinates(item)}" aria-hidden="true">${media(item, true)}</span>`).join('');
    }

    function render(voice = true) {
      const current = step();
      checkpoints = 0;
      settled = false;
      moved = false;
      resetGesture();
      updateProgress();
      scene(stageScene());
      board.dataset.effect = current.effect;
      board.dataset.mode = current.kind;
      board.dataset.guidedMove = String(Boolean(current.dropPrompt));
      const light = current.piece || current.stops?.[0] || { x: 28, y: 55 };
      board.style.setProperty('--lens-x', light.x + '%');
      board.style.setProperty('--lens-y', light.y + '%');
      prompt.textContent = stepPrompt();
      query('[data-p2-listen]').hidden = false;
      choiceTray.innerHTML = current.kind === 'choose'
        ? current.choices.map((item, index) =>
          `<button type="button" class="p2-option" data-p2-option="${index}" aria-label="${label(item)}">${media(item)}</button>`).join('')
        : current.sound ? '<button type="button" class="p2-sound" data-p2-sound>🔊 Play the drip</button>' : '';
      if (current.kind === 'follow') drawTrail();
      else {
        const targets = (current.targets || []).map((point, index) =>
          marker(point, `data-p2-target="${index}"`, current.kind === 'move' ? 'p2-drop' : 'p2-find')).join('');
        const piece = current.piece ? marker(current.piece, 'data-p2-piece aria-pressed="false"',
          'p2-piece' + spriteClass(current.piece), media(current.piece, true)) : '';
        const showGap = current.piece && (current.effect === 'paint' || current.cover);
        const cover = showGap
          ? `<span class="p2-piece-gap${current.cover ? ' p2-outline-slot' : ''}" aria-hidden="true" style="${coordinates(current.targets[0])}">${current.cover ? media(current.piece, true) : ''}</span>`
          : '';
        layer.innerHTML = marks() + decorations(current) + cover + targets + piece;
      }
      setFeedback();
      if (voice && !document.hidden) say(stepPrompt());
    }

    function finish() {
      finishSet.add(selected.key);
      if (game.result) {
        scene(game.result);
        layer.replaceChildren();
      } else if (step().kind !== 'follow') layer.innerHTML = marks();
      else {
        layer.querySelector('.p2-burst')?.remove();
        if (step().stamp) layer.insertAdjacentHTML('beforeend', marks());
      }
      board.dataset.mode = 'complete';
      if (step().effect === 'zoom') board.style.setProperty('--focus', `${step().targets[0].x}% ${step().targets[0].y}%`);
      prompt.textContent = answer();
      query('[data-p2-listen]').hidden = true;
      result.hidden = false;
      choiceTray.replaceChildren();
      query('[data-p2-answer]').textContent = answer();
      setFeedback();
      updateProgress();
      status.textContent = 'Activity complete';
      query('[data-p2-hear-answer]').focus({ preventScroll: true });
      if (!document.hidden) say(answer());
    }

    function good(node, point = null) {
      if (settled) return;
      settled = true;
      const current = step();
      node?.classList.add('is-correct');
      if (point) {
        const keepPiece = ['stamp', 'pin', 'space', 'snow', 'dry', 'safe', 'lift', 'warm', 'photo', 'lens', 'lantern'].includes(current.effect);
        if (current.leaveMark !== false) {
          const snapshot = current.capture;
          const piece = snapshot ? { art: stageScene() } : current.stamp || (keepPiece ? current.piece : null);
          placements.push({ point, piece, effect: current.effect, scene: stageScene(), snapshot });
        }
        layer.insertAdjacentHTML('beforeend', `<span class="p2-burst" data-effect="${escape(current.effect)}" style="${coordinates(point)}" aria-hidden="true"></span>`);
      }
      const praise = current.capture ? 'Photo saved!' : 'Great!';
      setFeedback(current.sayTarget && point ? point.label + '!' : praise, 'good');
      const next = () => {
        timer = null;
        if (!dialog.open) return;
        if (stepIndex + 1 === game.steps.length) finish();
        else {
          stepIndex++;
          render();
          const nextControl = layer.querySelector('[data-p2-piece]') ||
            layer.querySelector('[data-p2-step]') || layer.querySelector('[data-p2-target]') ||
            choiceTray.querySelector('button');
          nextControl?.focus({ preventScroll: true });
        }
      };
      timer = setTimeout(next, 460);
    }

    function tryAgain(node, message = 'Try another spot.') {
      board.classList.remove('is-dragging');
      if (node) {
        node.classList.remove('is-wrong');
        void node.offsetWidth;
        node.classList.add('is-wrong');
      }
      setFeedback(message, 'try');
    }

    function markTarget(index, node) {
      const current = step();
      if (index !== 0) {
        tryAgain(node);
        return;
      }
      const point = current.targets[index];
      const piece = layer.querySelector('[data-p2-piece]');
      if (piece) {
        piece.style.setProperty('--x', point.x + '%');
        piece.style.setProperty('--y', point.y + '%');
        piece.classList.add('is-landed');
        if (current.landArt) {
          layer.querySelector('.p2-decoration')?.remove();
          piece.innerHTML = media({ art: current.landArt }, true);
        }
      }
      layer.querySelector('.p2-piece-gap')?.remove();
      good(node, point);
    }

    function advanceTrail(focus = false) {
      const current = step();
      if (settled || checkpoints >= current.stops.length) return;
      checkpoints++;
      drawTrail();
      if (checkpoints === current.stops.length) {
        good(null, current.stops[checkpoints - 1]);
      } else if (focus) {
        layer.querySelector('[data-p2-step]')?.focus({ preventScroll: true });
      }
    }

    function boardClick(event) {
      const button = event.target.closest('button');
      if (button === photoViewer) {
        closePhoto();
        return;
      }
      if (!button || moved || !photoViewer.hidden) return;
      if (button.hasAttribute('data-p2-photo')) {
        openPhoto(button);
        return;
      }
      if (settled || !result.hidden) return;
      if (button.hasAttribute('data-p2-piece')) {
        setArmed(!armed);
        if (step().dropPrompt) {
          setFeedback();
          if (armed) {
            layer.querySelector('[data-p2-target="0"]')?.focus({ preventScroll: true });
            if (!document.hidden) say(stepPrompt());
          }
        } else setFeedback(armed ? 'Now tap where it goes.' : '');
      } else if (button.hasAttribute('data-p2-target')) {
        if (step().kind === 'move' && !armed) {
          if (!step().dropPrompt) setFeedback('Pick up the ' + step().piece.label.toLowerCase() + ' first.', 'try');
          return;
        }
        markTarget(Number(button.dataset.p2Target), button);
      } else if (button.hasAttribute('data-p2-step')) {
        advanceTrail(true);
      }
    }

    function pointerDown(event) {
      if (!photoViewer.hidden || settled || pointer || (event.pointerType === 'mouse' && event.button !== 0)) return;
      const source = event.target.closest('[data-p2-piece], [data-p2-step]');
      if (!source) return;
      moved = false;
      pointer = { id: event.pointerId, start: { x: event.clientX, y: event.clientY }, source, last: null };
    }

    function pointerMove(event) {
      if (!pointer || event.pointerId !== pointer.id || settled) return;
      const position = { x: event.clientX, y: event.clientY };
      if (!moved && distance(pointer.start, position) < 7) return;
      if (!moved) {
        moved = true;
        board.setPointerCapture(event.pointerId);
        board.classList.add('is-dragging');
      }
      const rect = board.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, (position.x - rect.left) * 100 / rect.width));
      const y = Math.max(0, Math.min(100, (position.y - rect.top) * 100 / rect.height));
      board.style.setProperty('--lens-x', x + '%');
      board.style.setProperty('--lens-y', y + '%');
      const current = step();
      if (current.kind === 'move') {
        pointer.source.style.setProperty('--x', x + '%');
        pointer.source.style.setProperty('--y', y + '%');
      } else {
        const start = pointer.last || pointer.start;
        while (!settled && pathHits(start, position, at(current.stops[checkpoints], rect), 26)) advanceTrail();
      }
      pointer.last = position;
    }

    function pointerEnd(event) {
      if (!pointer || event.pointerId !== pointer.id) return;
      const source = pointer.source;
      const dragged = moved;
      const current = step();
      if (!dragged && event.type === 'pointerup') {
        pointer = null;
        return;
      }
      resetGesture();
      if (dragged && current.kind === 'move') {
        const rect = board.getBoundingClientRect();
        const position = { x: event.clientX, y: event.clientY };
        const near = current.targets.map(point => distance(at(point, rect), position));
        const nearest = Math.min(...near);
        const index = near.indexOf(nearest);
        const dropRadius = current.dropPrompt ? 44 : 32;
        if (event.type === 'pointerup' && nearest <= dropRadius && index === 0) {
          markTarget(index, layer.querySelector('[data-p2-target="0"]'));
        } else {
          source.style.setProperty('--x', current.piece.x + '%');
          source.style.setProperty('--y', current.piece.y + '%');
          if (event.type === 'pointerup') {
            if (current.dropPrompt) setFeedback();
            else tryAgain(index < 0 ? source : layer.querySelector(`[data-p2-target="${index}"]`), 'Try the drop spot again.');
          }
        }
      }
      // A pointer drag may dispatch a trailing click. Keyboard activation and
      // the next pointer down can still use the same target immediately.
      if (dragged) queueMicrotask(() => { moved = false; });
    }

    function replay() {
      clear();
      stepIndex = 0;
      placements = [];
      result.hidden = true;
      title.textContent = game.title;
      render();
    }

    function open() {
      if (dialog.open || !game) return;
      pauseVideo();
      dialog.showModal();
      replay();
      query('[data-p2-close]').focus({ preventScroll: true });
    }

    function close(restoreFocus = true) {
      if (!dialog.open) return;
      clear();
      dialog.close();
      if (restoreFocus) activityButton.focus({ preventScroll: true });
    }

    activityButton.onclick = open;
    board.addEventListener('click', boardClick);
    board.addEventListener('pointerdown', pointerDown);
    board.addEventListener('pointermove', pointerMove);
    board.addEventListener('pointerup', pointerEnd);
    board.addEventListener('pointercancel', pointerEnd);
    board.addEventListener('lostpointercapture', pointerEnd);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (photoViewer.hidden) close();
      else closePhoto();
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog) {
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
        return;
      }
      if (event.target.closest('[data-p2-close]')) close();
      else if (event.target.closest('[data-p2-listen]')) { stopSound(); say(stepPrompt()); }
      else if (event.target.closest('[data-p2-hear-answer]')) { stopSound(); say(answer()); }
      else if (event.target.closest('[data-p2-retry]')) replay();
      else if (event.target.closest('[data-p2-watch]')) { close(false); watchVideo(); }
      else if (event.target.closest('[data-p2-sound]') && step().sound) {
        stopSound();
        const url = resolve(step().sound);
        if (readyAudio.src !== url) readyAudio.src = url;
        try {
          readyAudio.currentTime = 0;
          readyAudio.play().catch(() => setFeedback('Tap Play the drip to listen again.'));
        } catch { setFeedback('Tap Play the drip to listen again.'); }
      } else {
        const option = event.target.closest('[data-p2-option]');
        if (option && photoViewer.hidden && !settled && step().kind === 'choose') {
          if (Number(option.dataset.p2Option) === step().answer) good(option);
          else tryAgain(option, 'Look at the picture and try again.');
        }
      }
    });

    return {
      select(item) {
        close(false);
        selected = item;
        game = gameFor(item);
        entry.hidden = !game;
        status.textContent = finishSet.has(item.key) ? 'Activity complete' : '';
        entry.classList.remove('is-ready');
      },
      ended() {
        if (!game || dialog.open || finishSet.has(selected.key)) return;
        status.textContent = 'Ready to play!';
        entry.classList.add('is-ready');
      },
      videoStarted() { close(false); stopSound(); },
      suspended() { if (dialog.open) { resetGesture(); stopSound(); } },
      dispose() {
        close(false);
        activityButton.onclick = null;
        dialog.remove();
      },
    };
  }

  window.M10Page2Practice = { mount };
})();
