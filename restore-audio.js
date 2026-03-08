// 音频恢复脚本 - 如果音频突然没有声音了，在控制台运行此代码

(function restoreAudio() {
  console.log('尝试恢复音频...');

  // 检查是否有 audioContext
  if (typeof audioContext !== 'undefined' && audioContext) {
    console.log('AudioContext 状态:', audioContext.state);

    // 尝试恢复
    if (audioContext.state === 'suspended') {
      audioContext.resume().then(() => {
        console.log('✅ AudioContext 已恢复');
        if (typeof updateAudioStatus === 'function') {
          updateAudioStatus();
        }
      }).catch(err => {
        console.error('❌ 恢复失败:', err);
      });
    } else if (audioContext.state === 'running') {
      console.log('✅ AudioContext 已经在运行中');
    } else {
      console.log('⚠️ AudioContext 状态异常:', audioContext.state);
    }
  } else {
    console.log('❌ AudioContext 不存在，尝试重新创建...');

    // 重新初始化
    if (typeof initAudio === 'function') {
      initAudio();
    } else {
      console.error('initAudio 函数不存在');
    }
  }

  // 测试声音
  setTimeout(() => {
    if (typeof audioContext !== 'undefined' && audioContext && audioContext.state === 'running') {
      console.log('播放测试声音...');
      try {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();

        oscillator.connect(gain);
        gain.connect(audioContext.destination);

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(440, audioContext.currentTime); // A4 音符
        oscillator.frequency.exponentialRampToValueAtTime(220, audioContext.currentTime + 0.5);

        gain.gain.setValueAtTime(0.1, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);

        console.log('✅ 测试声音播放完成');
      } catch (err) {
        console.error('❌ 测试声音播放失败:', err);
      }
    } else {
      console.log('⚠️ 未播放测试声音（音频未就绪）');
    }
  }, 500);
})();