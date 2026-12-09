import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, MouseEvent } from 'react';
import { gsap } from 'gsap';
import html2canvas from 'html2canvas';
import lottie from 'lottie-web';
import fuRingAnimation from './assets/fu-ring.json';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import type { Engine, ISourceOptions } from '@tsparticles/engine';
import { loadSlim } from '@tsparticles/slim';
import {
  ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, ChevronRight,
  CircleHelp, Download, Heart, Home, Landmark,
  ScanLine, Settings2, Sparkles, Stamp, Upload, UserRound,
  X, BookOpen
} from 'lucide-react';
import { themes, getTheme } from './data/themes';
import type { Theme } from './data/themes';
import { getApiStatus, recognizeFu } from './lib/api';
import type { RecognitionResult } from './lib/api';

type View = 'home' | 'scan' | 'result' | 'culture' | 'collection' | 'profile';
type Tab = 'home' | 'scan' | 'culture' | 'collection' | 'profile';

let particlesInitialization: Promise<void> | null = null;

const particleOptions: ISourceOptions = {
  background: { color: { value: 'transparent' } },
  fpsLimit: 45,
  particles: {
    number: { value: 38, density: { enable: true, width: 900, height: 900 } },
    color: { value: ['#E7C98E', '#F5E4BD', '#B98C56'] },
    shape: { type: 'circle' },
    opacity: { value: { min: 0.12, max: 0.5 } },
    size: { value: { min: 1, max: 3 } },
    move: { enable: true, direction: 'top', speed: { min: 0.12, max: 0.5 }, random: true, straight: false, outModes: { default: 'out' } },
    links: { enable: false }
  },
  detectRetina: true
};

const tabs: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: '首页', icon: Home },
  { id: 'scan', label: '识福', icon: ScanLine },
  { id: 'culture', label: '福文化', icon: Landmark },
  { id: 'collection', label: '我的五福', icon: Stamp },
  { id: 'profile', label: '我的', icon: UserRound }
];

const collectionMarks = ['智', '能', '', '工', '程'] as const;

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}>
    <div className="brand-mark"><span>福</span><i /></div>
    <div className="brand-copy"><strong>智能工程学院冬至特别企划</strong><small>INTELLIGENT ENGINEERING</small></div>
  </div>;
}

function ThemeArtwork({ theme, large = false }: { theme: Theme; large?: boolean }) {
  return <div className={`theme-art art-${theme.id} ${large ? 'art-large' : ''}`} style={{ '--theme-color': theme.color, '--theme-accent': theme.accent } as CSSProperties}>
    <div className="art-glow" /><div className="art-orbit art-orbit-one" /><div className="art-orbit art-orbit-two" />
    <div className="art-symbol">{theme.symbol}</div>
    <div className="art-object">{theme.id === 'tuan-yuan' ? '米时' : theme.id === 'mo-li' ? '茉莉' : theme.id === 'jiang-xin' ? '匠' : theme.id === 'min-wei' ? '鲜' : '韵'}</div>
    <div className="art-leaf art-leaf-one">✿</div><div className="art-leaf art-leaf-two">✧</div>
    <span className="art-caption">{theme.category}</span>
  </div>;
}

function App() {
  const [view, setView] = useState<View>('home');
  const [cultureDetail, setCultureDetail] = useState(false);
  const [activeThemeId, setActiveThemeId] = useState(themes[0].id);
  const [unlocked, setUnlocked] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('fujian-fu-unlocked') || '[]'); } catch { return []; }
  });
  const [apiStatus, setApiStatus] = useState<{ configured: boolean; model: string } | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [recognition, setRecognition] = useState<RecognitionResult | null>(null);
  const [capturedImage, setCapturedImage] = useState('');
  const [scanMessage, setScanMessage] = useState('把手写的福字放入取景框');
  const [showCardModal, setShowCardModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showHowModal, setShowHowModal] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [toast, setToast] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStageRef = useRef<HTMLDivElement>(null);
  const cameraFrameRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const lottieRef = useRef<HTMLDivElement>(null);
  const certificateRef = useRef<HTMLDivElement>(null);
  const homeRef = useRef<HTMLDivElement>(null);
  const cultureRef = useRef<HTMLDivElement>(null);
  const [particlesReady, setParticlesReady] = useState(false);
  const activeTheme = getTheme(activeThemeId);
  const activeTab: Tab = view === 'result' ? 'scan' : view;

  useEffect(() => {
    const particleInit = particlesInitialization ??= initParticlesEngine(async (engine: Engine) => { await loadSlim(engine); });
    particleInit.then(() => setParticlesReady(true));
    getApiStatus().then(setApiStatus).catch(() => setApiStatus({ configured: false, model: '服务不可用' }));
    return () => {
      const stream = videoRef.current?.srcObject as MediaStream | null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => { localStorage.setItem('fujian-fu-unlocked', JSON.stringify(unlocked)); }, [unlocked]);

  useEffect(() => {
    if (view !== 'result' || !lottieRef.current) return;
    const animation = lottie.loadAnimation({ container: lottieRef.current, renderer: 'svg', loop: false, autoplay: true, animationData: fuRingAnimation });
    return () => animation.destroy();
  }, [view, recognition]);

  useEffect(() => {
    if (view !== 'result' || !successRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo('.mobile-success-character', { scale: 0.35, opacity: 0, rotate: -12 }, { scale: 1, opacity: 1, rotate: 0, duration: 0.78, ease: 'back.out(1.8)' });
      gsap.fromTo('.mobile-success-ring', { scale: 0.45, opacity: 0 }, { scale: 1, opacity: 1, duration: 1.05, ease: 'power2.out' });
      gsap.fromTo('.mobile-success-copy > *', { y: 14, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.1, duration: 0.5, delay: 0.35, ease: 'power2.out' });
    }, successRef);
    return () => ctx.revert();
  }, [view, recognition]);

  useEffect(() => {
    if (view !== 'culture' || !cultureDetail || !cultureRef.current) return;
    const ctx = gsap.context(() => gsap.fromTo('.mobile-culture-reveal', { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.08, ease: 'power2.out' }), cultureRef);
    return () => ctx.revert();
  }, [view, cultureDetail, activeThemeId]);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(''), 2400);
  }, []);

  const stopCamera = useCallback(() => {
    const video = videoRef.current;
    const stream = video?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
    if (video) video.srcObject = null;
    setCameraReady(false);
  }, []);

  const goTab = (tab: Tab) => {
    stopCamera();
    if (tab === 'culture') setCultureDetail(false);
    setView(tab);
    if (tab === 'scan') {
      setRecognition(null);
      setCameraError('');
      setScanMessage('把手写的福字放入取景框');
    }
  };

  const openTheme = (theme: Theme) => {
    stopCamera();
    setActiveThemeId(theme.id);
    setCultureDetail(true);
    setActiveStep(0);
    setView('culture');
  };

  const openScan = () => {
    stopCamera();
    setView('scan');
    setRecognition(null);
    setCapturedImage('');
    setCameraError('');
    setScanMessage('把手写的福字放入取景框');
  };

  const captureVideo = (video: HTMLVideoElement) => {
    const stage = cameraStageRef.current;
    const frame = cameraFrameRef.current;
    if (!stage || !frame || !video.videoWidth || !video.videoHeight) throw new Error('摄像头画面尚未准备好');

    // 按照 object-fit: cover 的实际显示比例，把取景框坐标映射回视频原图。
    const stageRect = stage.getBoundingClientRect();
    const frameRect = frame.getBoundingClientRect();
    const scale = Math.max(stageRect.width / video.videoWidth, stageRect.height / video.videoHeight);
    const renderedWidth = video.videoWidth * scale;
    const renderedHeight = video.videoHeight * scale;
    const offsetX = (stageRect.width - renderedWidth) / 2;
    const offsetY = (stageRect.height - renderedHeight) / 2;
    const sx = Math.max(0, (frameRect.left - stageRect.left - offsetX) / scale);
    const sy = Math.max(0, (frameRect.top - stageRect.top - offsetY) / scale);
    const sw = Math.min(video.videoWidth - sx, frameRect.width / scale);
    const sh = Math.min(video.videoHeight - sy, frameRect.height / scale);

    const canvas = document.createElement('canvas');
    const maxSide = 1500;
    const resize = Math.min(1, maxSide / Math.max(sw, sh));
    canvas.width = Math.max(1, Math.round(sw * resize));
    canvas.height = Math.max(1, Math.round(sh * resize));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('无法读取摄像头画面');
    context.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.9);
  };

  const cropUploadedImage = (dataUrl: string) => new Promise<string>((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      // 上传的卡片照片按中央手写区裁切，尽量排除边缘印刷文字。
      const cropWidth = image.width * 0.76;
      const cropHeight = image.height * 0.66;
      const sx = (image.width - cropWidth) / 2;
      const sy = (image.height - cropHeight) / 2;
      const maxSide = 1500;
      const resize = Math.min(1, maxSide / Math.max(cropWidth, cropHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(cropWidth * resize));
      canvas.height = Math.max(1, Math.round(cropHeight * resize));
      const context = canvas.getContext('2d');
      if (!context) return resolve(dataUrl);
      context.drawImage(image, sx, sy, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    image.onerror = () => reject(new Error('无法读取这张图片，请改用 JPG 或 PNG 格式。'));
    image.src = dataUrl;
  });

  const runRecognition = async (imageDataUrl: string) => {
    setCapturedImage(imageDataUrl);
    setIsRecognizing(true);
    setCameraError('');
    setScanMessage('正在识别手写福字');
    try {
      const result = await recognizeFu(imageDataUrl);
      setRecognition(result);
      stopCamera();
      if (result.isFu) {
        const remaining = themes.filter((theme) => !unlocked.includes(theme.id));
        const pool = remaining.length ? remaining : themes;
        const awarded = pool[Math.floor(Math.random() * pool.length)];
        setActiveThemeId(awarded.id);
        setUnlocked((prev) => prev.includes(awarded.id) ? prev : [...prev, awarded.id]);
        setScanMessage('识别成功');
        setView('result');
      } else {
        setScanMessage('没有识别到福字');
        notify(result.recognizedText ? '没有识别到「福」字，请调整书写区域再试一次' : '没有识别到清晰文字，请重新拍摄');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '识别失败';
      setCameraError(message);
      setScanMessage('识别失败');
      notify(message);
    } finally {
      stopCamera();
      setIsRecognizing(false);
    }
  };

  const startCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (cameraStarting || cameraReady) return;
    setCameraStarting(true);
    setCameraError('');
    let stream: MediaStream | null = null;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('当前浏览器不支持摄像头，请使用图片上传');
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }
      });
      video.srcObject = stream;
      await video.play();
      setCameraReady(true);
      setScanMessage('将手写福字对准取景框');
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      video.srcObject = null;
      const message = error instanceof Error ? error.message : '摄像头启动失败';
      setCameraError(message.includes('Permission') || message.includes('NotAllowed') ? '请允许浏览器使用摄像头，或改用图片上传。' : message);
    } finally {
      setCameraStarting(false);
    }
  };

  useEffect(() => {
    if (view === 'scan' && !cameraReady) void startCamera();
  }, [view]);

  const fileToDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { notify('请选择图片文件'); return; }
    try {
      const rawImage = await fileToDataUrl(file);
      const image = await cropUploadedImage(rawImage);
      stopCamera();
      await runRecognition(image);
    } catch (error) {
      notify(error instanceof Error ? error.message : '图片处理失败');
    } finally {
      event.target.value = '';
    }
  };

  const downloadCertificate = async () => {
    if (!certificateRef.current) return;
    try {
      const canvas = await html2canvas(certificateRef.current, { scale: 2, backgroundColor: '#f5ead9', useCORS: true });
      const link = document.createElement('a');
      link.download = '福见榕城-我的冬至福印.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch { notify('纪念卡生成失败，请稍后重试'); }
  };

  const closeModal = () => { setShowCardModal(false); setShowPrintModal(false); setShowHowModal(false); };

  return <div className="app-shell mobile-app-shell">
    <header className="mobile-topbar">
      <button className="mobile-brand-button" onClick={() => goTab('home')} aria-label="返回首页"><Brand compact/></button>
      <div className="mobile-top-actions">
        <span className={`mobile-api-dot ${apiStatus?.configured ? 'is-live' : 'is-offline'}`} title={apiStatus?.configured ? 'Qwen-VL-OCR 已配置' : '识别服务待配置'} />
        <button className="mobile-top-scan" onClick={openScan} aria-label="开始识福"><ScanLine size={19}/></button>
      </div>
    </header>

    {view === 'home' && <main className="mobile-content mobile-home" ref={homeRef}>
      <section className="mobile-home-hero">
        {particlesReady && <Particles id="mobile-home-particles" options={particleOptions} className="mobile-home-particles"/>}
        <div className="mobile-home-copy">
          <span className="mobile-eyebrow">智能工程学院 · 冬至特别企划</span>
          <h1>笔墨<span>迎福</span></h1>
          <p>一笔写福，一镜识福，一城见福。</p>
          <button className="mobile-primary" onClick={openScan}>开启寻福 <ArrowRight size={17}/></button>
        </div>
        <div className="mobile-home-seal"><div className="home-seal-halo"/><div className="home-seal-paper"><span>福</span><small>FUZHOU</small></div><div className="home-seal-stamp">榕</div><span className="home-flower flower-one">✿</span><span className="home-flower flower-two">✧</span></div>
        <div className="mobile-home-bottomline"><span>FU ZHOU · WINTER SOLSTICE</span><span>2026</span></div>
      </section>

      <section className="mobile-feature-row">
        <div><Camera size={18}/><strong>AI识福</strong></div>
        <div><Landmark size={18}/><strong>闽都文化</strong></div>
        <div><Stamp size={18}/><strong>五福集章</strong></div>
      </section>

      <section className="mobile-home-themes">
        <div className="mobile-section-heading"><div><span>FUZHOU CULTURE</span><h2>榕城五福</h2></div><button onClick={() => goTab('culture')}>全部 <ChevronRight size={16}/></button></div>
        <div className="mobile-theme-preview">{themes.map((theme) => <button key={theme.id} className="mobile-theme-mini" onClick={() => openTheme(theme)} style={{ '--theme-color': theme.color, '--theme-accent': theme.accent } as CSSProperties}><span>{theme.symbol}</span><strong>{theme.name}</strong></button>)}</div>
      </section>

      <button className="mobile-home-note" onClick={() => setShowHowModal(true)}><span><Heart size={18}/></span><div><strong>冬至有福，榕城有你</strong><small>看看怎么玩</small></div><ChevronRight size={18}/></button>
    </main>}

    {view === 'scan' && <main className="mobile-content mobile-scan-page">
      <div className="mobile-page-heading"><div><span>WRITE A BLESSING</span><h1>识福</h1></div><div className={`mobile-ai-state ${apiStatus?.configured ? 'is-live' : 'is-offline'}`}><i/> {apiStatus?.configured ? 'AI 已配置' : '待配置'}</div></div>
      <div className="mobile-camera-card">
        <div className="mobile-camera-stage" ref={cameraStageRef}>
          <video ref={videoRef} className={`mobile-camera-video ${cameraReady ? 'visible' : ''}`} muted playsInline/>
          {!cameraReady && <div className="mobile-camera-placeholder"><div className="mobile-camera-fu">福</div><div className="mobile-camera-guidance"><div className="mobile-camera-icon"><Camera size={25}/></div><span>把福字放进镜头</span></div></div>}
          <div className={`mobile-camera-frame ${isRecognizing ? 'recognizing' : ''}`} ref={cameraFrameRef}><i className="corner tl"/><i className="corner tr"/><i className="corner bl"/><i className="corner br"/><div className="mobile-scan-beam"/>{isRecognizing && <div className="mobile-frame-ai-overlay"><div className="mobile-frame-ai-ring"><span>福</span></div></div>}</div>
          <span className="mobile-camera-label">{cameraReady ? 'CAMERA LIVE' : 'CAMERA READY'}</span>
        </div>
        <div className="mobile-camera-status"><span className={isRecognizing ? 'working' : ''}>{isRecognizing ? 'Qwen 正在识别' : scanMessage}</span></div>
        {cameraError && <div className="mobile-error">{cameraError}</div>}
        <div className="mobile-camera-actions">
          {!cameraReady ? <button className="mobile-primary full" onClick={startCamera} disabled={isRecognizing || cameraStarting}><Camera size={18}/> {cameraStarting ? '正在打开相机' : cameraError ? '重试打开相机' : '打开相机'}</button> : <button className="mobile-primary full" onClick={() => { if (videoRef.current) { try { const image = captureVideo(videoRef.current); void runRecognition(image); } catch (error) { notify(error instanceof Error ? error.message : '拍摄失败'); } } }} disabled={isRecognizing}><ScanLine size={18}/> {isRecognizing ? '正在识别' : '一键识福'}</button>}
          <div className="mobile-secondary-actions"><button onClick={() => fileInputRef.current?.click()} disabled={isRecognizing}><Upload size={17}/> 上传照片</button>{cameraReady && <button onClick={stopCamera}>关闭相机</button>}</div>
          <input ref={fileInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleUpload}/>
        </div>
      </div>
      {!apiStatus?.configured && <div className="mobile-api-warning">识别服务尚未配置，添加百炼 API Key 后即可使用。</div>}
    </main>}

    {view === 'result' && <main className="mobile-content mobile-result-page" ref={successRef}>
      {particlesReady && <Particles id="mobile-result-particles" options={{ ...particleOptions, particles: { ...particleOptions.particles, number: { value: 72 }, move: { enable: true, direction: 'top', speed: { min: 0.3, max: 1.1 }, random: true, outModes: { default: 'out' } }, size: { value: { min: 1, max: 4 } } } }} className="mobile-result-particles"/>}
      <div className="mobile-result-back"><button onClick={openScan}><ArrowLeft size={17}/> 再识一次</button></div>
      <div className="mobile-success-stage">
        <div className="mobile-lottie-burst" ref={lottieRef}/><div className="mobile-success-ring ring-one"/><div className="mobile-success-ring ring-two"/><div className="mobile-success-ring ring-three"/>
        <div className="mobile-success-character">福</div><div className="mobile-success-stamp">{activeTheme.symbol}</div><span className="success-star star-one">✦</span><span className="success-star star-two">✧</span>
      </div>
      <div className="mobile-success-copy">
        <span className="mobile-success-kicker"><CheckCircle2 size={15}/> AI识别成功</span>
        <h1>获得{activeTheme.name}</h1>
        <p>识别到手写「福」，随机送你一枚榕城福印。</p>
        {capturedImage && <div className="mobile-captured-preview"><img src={capturedImage} alt="刚刚识别的手写福字"/><span>你的手写作品</span></div>}
        <div className="mobile-result-theme"><span style={{ background: activeTheme.color }}>{activeTheme.symbol}</span><div><strong>{activeTheme.name}</strong><small>{activeTheme.tagline}</small></div><ChevronRight size={18}/></div>
        <button className="mobile-primary full" onClick={() => openTheme(activeTheme)}>了解这枚福 <ArrowRight size={17}/></button>
        <button className="mobile-outline full" onClick={() => goTab('collection')}><Stamp size={17}/> 查看我的五福</button>
      </div>
    </main>}

    {view === 'culture' && <main className="mobile-content mobile-culture-page" ref={cultureRef}>
      {!cultureDetail ? <>
        <div className="mobile-page-heading"><div><span>FUZHOU CULTURE</span><h1>福文化</h1></div><span className="mobile-count-pill">5 个主题</span></div>
        <p className="mobile-culture-intro">从一枚福字，认识一座城。</p>
        <div className="mobile-culture-grid">{themes.map((theme, index) => <button key={theme.id} className="mobile-culture-card" onClick={() => openTheme(theme)} style={{ '--theme-color': theme.color, '--theme-accent': theme.accent } as CSSProperties}><div className="mobile-culture-card-top"><span>0{index + 1}</span>{unlocked.includes(theme.id) && <Check size={15}/>}</div><ThemeArtwork theme={theme}/><div className="mobile-culture-card-copy"><strong>{theme.name}</strong><span>{theme.tagline}</span><small>{theme.category}</small></div></button>)}</div>
      </> : <>
        <div className="mobile-detail-top"><button onClick={() => setCultureDetail(false)}><ArrowLeft size={17}/> 福文化</button><span>{activeTheme.code}</span></div>
        <section className="mobile-culture-detail-hero" style={{ '--theme-color': activeTheme.color, '--theme-accent': activeTheme.accent } as CSSProperties}>
          <div className="mobile-culture-detail-copy mobile-culture-reveal"><span>{activeTheme.subtitle}</span><h1>{activeTheme.name}</h1><p>{activeTheme.tagline}</p></div>
          <div className="mobile-culture-detail-art mobile-culture-reveal"><ThemeArtwork theme={activeTheme} large/></div>
        </section>
        <section className="mobile-culture-story mobile-culture-reveal"><span className="mobile-card-kicker">THE STORY</span><h2>{activeTheme.short}</h2><p>{activeTheme.detail}</p></section>
        <section className="mobile-culture-fact mobile-culture-reveal"><div><BookOpen size={17}/><strong>榕城小知识</strong></div><p>{activeTheme.fact}</p></section>
        <section className="mobile-culture-interaction mobile-culture-reveal"><div className="mobile-interaction-heading"><span>文化探索</span><b>0{activeStep + 1} / 0{activeTheme.steps.length}</b></div><h3>{activeTheme.steps[activeStep]}</h3><p>{activeTheme.interaction}</p><div className="mobile-interaction-controls"><button onClick={() => setActiveStep((prev) => (prev - 1 + activeTheme.steps.length) % activeTheme.steps.length)} aria-label="上一步"><ArrowLeft size={16}/></button><div>{activeTheme.steps.map((_, i) => <button key={i} className={i === activeStep ? 'active' : ''} onClick={() => setActiveStep(i)} aria-label={`第${i + 1}步`}/>)}</div><button onClick={() => setActiveStep((prev) => (prev + 1) % activeTheme.steps.length)} aria-label="下一步"><ArrowRight size={16}/></button></div></section>
        <button className="mobile-primary full mobile-collect-cta" onClick={() => goTab('collection')}><Stamp size={17}/> 查看我的五福</button>
        <div className="mobile-next-theme"><span>继续探索</span>{themes.filter((theme) => theme.id !== activeTheme.id).slice(0, 2).map((theme) => <button key={theme.id} onClick={() => openTheme(theme)}><span style={{ background: theme.color }}>{theme.symbol}</span>{theme.name}<ChevronRight size={15}/></button>)}</div>
      </>}
    </main>}

    {view === 'collection' && <main className="mobile-content mobile-collection-page">
      <div className="mobile-page-heading"><div><span>YOUR BLESSINGS</span><h1>我的五福</h1></div><div className="mobile-collection-total"><strong>{unlocked.length}<small>/5</small></strong><span>已收集</span></div></div>
      <div className="mobile-collection-progress"><div style={{ width: `${unlocked.length * 20}%` }}/></div>
      <div className="mobile-seal-grid">{themes.map((theme, index) => <div key={theme.id} className={`mobile-seal-slot ${unlocked.includes(theme.id) ? 'collected' : ''}`}><span className="mobile-seal-number">0{index + 1}</span><div className={`mobile-seal-face ${index === 2 ? 'emblem-face' : ''}`}>{index === 2 ? <img className="mobile-seal-emblem" src={`${import.meta.env.BASE_URL}academy-emblem.jpg`} alt="智能工程学院院徽"/> : collectionMarks[index]}</div></div>)}</div>
      <div className="mobile-collection-message"><Sparkles size={19}/><div><strong>{unlocked.length === 5 ? '榕城五福，集齐了。' : '每一枚福印，都是一份祝福。'}</strong><span>{unlocked.length === 5 ? '你的专属冬至纪念卡已可生成。' : `再识别 ${5 - unlocked.length} 次福字，继续收集。`}</span></div></div>
      <button className="mobile-primary full" onClick={() => setShowCardModal(true)} disabled={unlocked.length === 0}><Download size={17}/> 生成纪念卡</button>
    </main>}

    {view === 'profile' && <main className="mobile-content mobile-profile-page">
      <div className="mobile-page-heading"><div><span>ABOUT THE PROJECT</span><h1>我的</h1></div><div className="mobile-profile-avatar">福</div></div>
      <section className="mobile-profile-brand"><div className="mobile-profile-seal">榕</div><div><h2>笔墨迎福</h2><p>智能工程学院冬至数字文化互动</p></div></section>
      <section className="mobile-profile-list">
        <button onClick={() => setShowHowModal(true)}><span><CircleHelp size={18}/> 活动玩法</span><ChevronRight size={17}/></button>
        <button onClick={() => setShowPrintModal(true)}><span><Stamp size={18}/> 实体福卡预览</span><ChevronRight size={17}/></button>
        <button onClick={() => notify(apiStatus?.configured ? `已配置 ${apiStatus.model}` : '请在 CloudBase 配置 QWEN_API_KEY')}><span><Settings2 size={18}/> 识别服务状态</span><span className={`mobile-profile-status ${apiStatus?.configured ? 'is-live' : 'is-offline'}`}>{apiStatus?.configured ? '已配置' : '待配置'}</span></button>
      </section>
      <div className="mobile-profile-footer"><span>笔墨迎福 · V1.2</span><strong>愿你所写皆成愿，所遇皆是福。</strong></div>
    </main>}

    <nav className="mobile-bottom-nav" aria-label="主导航">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={activeTab === id ? 'active' : ''} onClick={() => goTab(id)} aria-current={activeTab === id ? 'page' : undefined}><span className="mobile-nav-icon"><Icon size={20} strokeWidth={activeTab === id ? 2.25 : 1.7}/>{id === 'collection' && unlocked.length > 0 && <i>{unlocked.length}</i>}</span><small>{label}</small></button>)}</nav>

    {showPrintModal && <div className="modal-backdrop" onClick={closeModal}><div className="print-modal" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}><button className="modal-close" onClick={closeModal}><X size={18}/></button><div className="section-kicker">PHYSICAL BLESSING CARD</div><h2>手写福卡</h2><div className="physical-card" style={{ "--theme-color": "#A63F36", "--theme-accent": "#E7D1A7" } as CSSProperties}><div className="physical-card-head"><span>福见榕城 · 写福卡</span><span>INTELLIGENT ENGINEERING</span></div><div className="physical-card-title">一笔写福</div><div className="physical-card-tagline">写下你的福，遇见榕城文化</div><div className="physical-card-writing"><span aria-hidden="true"/><small>在此落笔</small></div><div className="physical-card-bottom"><div><strong>一笔写福 · 一镜识福 · 一城见福</strong><small>智能工程学院冬至主题活动</small></div><div className="physical-card-mark">榕</div></div></div><div className="print-modal-actions"><button className="btn-primary" onClick={() => window.print()}><Download size={16}/> 打印 / 保存</button><button className="btn-ghost-dark" onClick={closeModal}>关闭</button></div></div></div>}

    {showCardModal && <div className="modal-backdrop" onClick={closeModal}><div className="certificate-modal" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}><button className="modal-close" onClick={closeModal} aria-label="关闭纪念卡"><X size={18}/></button><div className="certificate" ref={certificateRef}><div className="certificate-topline">FUZHOU · WINTER SOLSTICE · 2026</div><div className="certificate-flower">✿</div><div className="certificate-title">笔墨迎福</div><div className="certificate-subtitle">我的冬至五福纪念卡</div><div className="certificate-seals">{themes.map((theme, index) => <div key={theme.id} className={unlocked.includes(theme.id) ? 'seal-collected' : 'seal-empty'}><span className={index === 2 ? 'certificate-seal-emblem' : undefined}>{index === 2 ? <img src={`${import.meta.env.BASE_URL}academy-emblem.jpg`} alt="智能工程学院院徽"/> : collectionMarks[index]}</span><small>0{index + 1}</small></div>)}</div><div className="certificate-message">愿你所写皆成愿，所遇皆是福。</div><div className="certificate-footer">智能工程学院 · 笔墨迎福数字文化体验</div></div><button className="btn-primary full" onClick={downloadCertificate}><Download size={16}/> 保存纪念卡图片</button></div></div>}

    {showHowModal && <div className="modal-backdrop" onClick={closeModal}><div className="how-modal" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}><button className="modal-close" onClick={closeModal}><X size={18}/></button><div className="section-kicker">HOW TO PLAY</div><h2>三步，遇见你的榕城福。</h2><div className="modal-step"><span>01</span><div><strong>亲手写福</strong><p>在福卡留白处亲手写下一个福字。</p></div></div><div className="modal-step"><span>02</span><div><strong>镜头识福</strong><p>打开相机，让 Qwen-VL-OCR 识别手写福字。</p></div></div><div className="modal-step"><span>03</span><div><strong>收下福气</strong><p>识别成功后随机获得一枚榕城福印。</p></div></div><button className="btn-primary full" onClick={() => { closeModal(); openScan(); }}>开始识福 <ArrowRight size={16}/></button></div></div>}

    {toast && <div className="toast-message"><CheckCircle2 size={16}/>{toast}</div>}
  </div>;
}

export default App;
