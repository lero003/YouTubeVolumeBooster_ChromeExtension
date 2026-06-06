/**
 * YouTube Volume Booster Main Script
 * 参照元(1次ソース):
 * - Web Audio API (MDN Web Docs): https://developer.mozilla.org/ja/docs/Web/API/Web_Audio_API
 */

let audioCtx = null;
let gainNode = null;
let currentSliderValue = 100;

/**
 * Web Audio APIのセットアップとGainNodeの適用
 * @param {HTMLVideoElement} video 
 */
function setupAudio(video) {
  // すでに接続済みの場合は重複接続を防ぐ（SPA対応）
  if (video.dataset.audioConnected === 'true') return;
  
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
    gainNode = audioCtx.createGain();
    // スライダーの現在の値（100 -> 1.0）を適用
    gainNode.gain.value = currentSliderValue / 100;
  }
  
  try {
    const source = audioCtx.createMediaElementSource(video);
    source.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    // 接続済みとしてマーク
    video.dataset.audioConnected = 'true';

    // ユーザーインタラクション時にAudioContextがsuspendされている可能性を考慮し、再開する処理
    video.addEventListener('play', () => {
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
    });
  } catch (err) {
    console.warn("YouTube Volume Booster: Failed to connect standard stream.", err);
  }
}

/**
 * UIの注入 (超ロング音量スライダー)
 */
function injectUI() {
  // すでに存在していればスキップ
  if (document.getElementById('yt-volume-booster-container')) return;

  // ytd-watch-metadata は動画のタイトルや詳細を含む主要コンテナ。ここに挿入する
  const target = document.querySelector('ytd-watch-metadata');
  if (!target) return;

  // UIラッパーの作成
  const wrapper = document.createElement('div');
  wrapper.id = 'yt-volume-booster-container';
  wrapper.className = 'yt-vb-wrapper';

  const label = document.createElement('span');
  label.className = 'yt-vb-label';
  label.textContent = '🔊 Volume Boost:';

  // 1%単位で微調整できるスライダー(step="1", max="400")
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.id = 'yt-volume-booster-slider';
  slider.min = '0';
  slider.max = '400';
  slider.step = '1';
  slider.value = currentSliderValue;

  const valueDisplay = document.createElement('span');
  valueDisplay.id = 'yt-volume-booster-value';
  valueDisplay.textContent = `${slider.value}%`;

  // スライダー操作時のイベントリスナー
  slider.addEventListener('input', (e) => {
    const val = parseInt(e.target.value, 10);
    currentSliderValue = val;
    valueDisplay.textContent = `${val}%`;
    
    // スライダー操作（ユーザーの能動的操作）時にAudioContextがsuspend状態なら再開（resume）する
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    // Web Audio API経由で音量を調整 (1.0 = 100%, 4.0 = 400%)
    if (gainNode) {
      gainNode.gain.value = val / 100;
    }
  });

  wrapper.appendChild(label);
  wrapper.appendChild(slider);
  wrapper.appendChild(valueDisplay);

  // コンテナの最上部（タイトルの上）に挿入する
  target.insertBefore(wrapper, target.firstChild);
}

// -------------------------------------------------------------
// YouTubeはSPA（Single Page Application）であり、
// 動的にDOMが書き換わるためsetIntervalで定期的に監視・適用する
// -------------------------------------------------------------
setInterval(() => {
  const video = document.querySelector('video');
  if (video) setupAudio(video);
  
  injectUI();
}, 1000);
