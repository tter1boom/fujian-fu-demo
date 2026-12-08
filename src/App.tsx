import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, MouseEvent } from 'react';
import { gsap } from 'gsap';
import QrScanner from 'qr-scanner';
import QrScannerWorkerPath from 'qr-scanner/qr-scanner-worker.min.js?url';
QrScanner.WORKER_PATH = QrScannerWorkerPath;
import { QRCodeSVG } from 'qrcode.react';
import html2canvas from 'html2canvas';
import lottie from 'lottie-web';
import fuRingAnimation from './assets/fu-ring.json';
import Particles, { initParticlesEngine } from '@tsparticles/react';
import type { Engine, ISourceOptions } from '@tsparticles/engine';
import { loadSlim } from '@tsparticles/slim';
import {
  ArrowLeft, ArrowRight, Camera, Check, CheckCircle2, ChevronRight,
  CircleHelp, Download, Flower2, Heart, Home, Landmark, LockKeyhole,
  ScanLine, Settings2, ShieldCheck, Sparkles, Stamp, Upload, UserRound,
  X, Zap, BookOpen, QrCode
} from 'lucide-react';
import { themes, getTheme, parseCardCode } from './data/themes';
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

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? 'brand-compact' : ''}`}>
    <div className="brand-mark"><span>福</span><i /></div>
    <div className="brand-copy"><strong>福见榕城</strong><small>INTELLIGENT ENGINEERING</small></div>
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
  const [apiStatus, setApiStatus] = useState<{ configured: boolean; mock: boolean; model: string } | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [isRecognizing, setIsRecognizing] = useState(false);
  const [recognition, setRecognition] = useState<RecognitionResult | null>(null);
  const [capturedImage, setCapturedImage] = useState('');
  const [scanMessage, setScanMessage] = useState('将手写福字和卡片主题码放入取景框');
  const [showCardModal, setShowCardModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printThemeId, setPrintThemeId] = useState(themes[0].id);
  const [showHowModal, setShowHowModal] = useState(false);
  const [activeStep, setActiveStep] = useState(0);
  const [toast, setToast] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const scannerRef = useRef<QrScanner | null>(null);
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
    getApiStatus().then(setApiStatus).catch(() => setApiStatus({ configured: false, mock: true, model: '本地演示' }));
    return () => { scannerRef.current?.destroy(); };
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
    scannerRef.current?.stop();
    scannerRef.current?.destroy();
    scannerRef.current = null;
    setCameraReady(false);
  }, []);

  const goTab = (tab: Tab) => {
    stopCamera();
    if (tab === 'culture') setCultureDetail(false);
    setView(tab);
    if (tab === 'scan') {
      setRecognition(null);
      setCameraError('');
      setScanMessage('将手写福字和卡片主题码放入取景框');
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
    setScanMessage('将手写福字和卡片主题码放入取景框');
  };

  const captureVideo = (video: HTMLVideoElement) => {
    const canvas = document.createElement('canvas');
    const maxSide = 1280;
    const scale = Math.min(1, maxSide / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('无法读取摄像头画面');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.86);
  };

  const runRecognition = async (imageDataUrl: string, theme: Theme) => {
    setActiveThemeId(theme.id);
    setCapturedImage(imageDataUrl);
    setIsRecognizing(true);
    setScanMessage('正在辨认手写福字');
    try {
      const result = await recognizeFu(imageDataUrl, theme.id);
      setRecognition(result);
      if (result.isFu) {
        setScanMessage('识别成功');
        setView('result');
      } else {
        setScanMessage('没有识别到清晰的福字');
        notify('没有识别到福字，请调整角度再试一次');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : '识别失败';
      setCameraError(message);
      notify(message);
    } finally {
      setIsRecognizing(false);
    }
  };

  const startCamera = async () => {
    const video = videoRef.current;
    if (!video) return;
    setCameraError('');
    try {
      const scanner = new QrScanner(video, (result) => {
        const theme = parseCardCode(result.data);
        const currentVideo = videoRef.current;
        if (!theme || !currentVideo || isRecognizing) return;
        let image = '';
        try { image = captureVideo(currentVideo); } catch (error) { setCameraError(error instanceof Error ? error.message : '画面读取失败'); return; }
        scanner.stop();
        scanner.destroy();
        scannerRef.current = null;
        setCameraReady(false);
        setActiveThemeId(theme.id);
        setScanMessage(`已识别${theme.name}`);
        void runRecognition(image, theme);
      }, { preferredCamera: 'environment', highlightScanRegion: false, highlightCodeOutline: false, maxScansPerSecond: 5, returnDetailedScanResult: true });
      scannerRef.current = scanner;
      await scanner.start();
      setCameraReady(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : '摄像头启动失败';
      setCameraError(message.includes('Permission') ? '请允许浏览器使用摄像头，或改用图片上传。' : message);
    }
  };

  const fileToDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('图片读取失败'));
    reader.readAsDataURL(file);
  });

  const compressImage = (dataUrl: string) => new Promise<string>((resolve) => {
    const image = new Image();
    image.onload = () => {
      const maxSide = 1500;
      const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      const context = canvas.getContext('2d');
      if (!context) return resolve(dataUrl);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { notify('请选择图片文件'); return; }
    try {
      const rawImage = await fileToDataUrl(file);
      const image = await compressImage(rawImage);
      stopCamera();
      let theme = activeTheme;
      try {
        const result = await QrScanner.scanImage(file, { returnDetailedScanResult: true });
        theme = parseCardCode(result.data) || activeTheme;
      } catch { /* 未检测到主题码时，使用当前选中的主题 */ }
      await runRecognition(image, theme);
    } catch (error) {
      notify(error instanceof Error ? error.message : '图片处理失败');
    } finally {
      event.target.value = '';
    }
  };

  const simulateDemo = async (theme: Theme = activeTheme) => {
    setActiveThemeId(theme.id);
    setIsRecognizing(true);
    setScanMessage('正在载入演示样本');
    const canvas = document.createElement('canvas');
    canvas.width = 720; canvas.height = 720;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#efe3ce'; ctx.fillRect(0, 0, 720, 720);
    ctx.strokeStyle = '#bd9b67'; ctx.lineWidth = 10; ctx.strokeRect(28, 28, 664, 664);
    ctx.strokeStyle = '#d3b887'; ctx.lineWidth = 2; ctx.strokeRect(48, 48, 624, 624);
    ctx.fillStyle = '#8d2d28'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 420px "Ma Shan Zheng", serif'; ctx.fillText('福', 360, 350);
    ctx.fillStyle = '#9c7b51'; ctx.font = '24px serif'; ctx.fillText('福见榕城 · 演示样本', 360, 630);
    const demoImage = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(demoImage);
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    setRecognition({ isFu: true, recognizedText: '福', confidence: 0.99, reason: '本地演示样本', provider: 'mock' });
    setView('result');
    setIsRecognizing(false);
  };

  const collectTheme = () => {
    if (!unlocked.includes(activeTheme.id)) setUnlocked((prev) => [...prev, activeTheme.id]);
    notify(`已收下${activeTheme.name}`);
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
        <span className={`mobile-api-dot ${!apiStatus || apiStatus.mock ? 'is-mock' : 'is-live'}`} title={!apiStatus || apiStatus.mock ? '演示模式' : 'AI 已连接'} />
        <button className="mobile-top-scan" onClick={openScan} aria-label="开始识福"><ScanLine size={19}/></button>
      </div>
    </header>

    {view === 'home' && <main className="mobile-content mobile-home" ref={homeRef}>
      <section className="mobile-home-hero">
        {particlesReady && <Particles id="mobile-home-particles" options={particleOptions} className="mobile-home-particles"/>}
        <div className="mobile-home-copy">
          <span className="mobile-eyebrow">智能工程学院 · 冬至特别企划</span>
          <h1>福见<span>榕城</span></h1>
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
      <div className="mobile-page-heading"><div><span>WRITE A BLESSING</span><h1>识福</h1></div><div className="mobile-ai-state"><i/> {!apiStatus || apiStatus.mock ? '演示模式' : 'AI 已连接'}</div></div>
      <div className="mobile-theme-picker">{themes.map((theme) => <button key={theme.id} className={activeThemeId === theme.id ? 'selected' : ''} onClick={() => setActiveThemeId(theme.id)} style={{ '--theme-color': theme.color } as CSSProperties}><span>{theme.symbol}</span>{theme.name}</button>)}</div>
      <div className="mobile-camera-card">
        <div className="mobile-camera-stage">
          <video ref={videoRef} className={`mobile-camera-video ${cameraReady ? 'visible' : ''}`} muted playsInline/>
          {!cameraReady && <div className="mobile-camera-placeholder"><div className="mobile-camera-icon"><Camera size={27}/></div><span>把福字放进镜头</span><div className="mobile-camera-fu">福</div></div>}
          <div className="mobile-camera-frame"><i className="corner tl"/><i className="corner tr"/><i className="corner bl"/><i className="corner br"/><div className="mobile-scan-beam"/></div>
          <span className="mobile-camera-label">{cameraReady ? 'CAMERA LIVE' : 'CAMERA READY'}</span>
        </div>
        <div className="mobile-camera-status"><span className={isRecognizing ? 'working' : ''}>{isRecognizing ? 'AI 正在识别' : scanMessage}</span><span>{activeTheme.code}</span></div>
        {cameraError && <div className="mobile-error">{cameraError}</div>}
        <div className="mobile-camera-actions">
          {!cameraReady ? <button className="mobile-primary full" onClick={startCamera} disabled={isRecognizing}><Camera size={18}/> 打开相机</button> : <button className="mobile-primary full" onClick={() => { if (videoRef.current) { const image = captureVideo(videoRef.current); stopCamera(); void runRecognition(image, activeTheme); } }} disabled={isRecognizing}><ScanLine size={18}/> 拍摄识别</button>}
          <div className="mobile-secondary-actions"><button onClick={() => fileInputRef.current?.click()}><Upload size={17}/> 上传照片</button><button onClick={() => simulateDemo(activeTheme)} disabled={isRecognizing}><Zap size={17}/> 体验演示</button></div>
          <input ref={fileInputRef} type="file" accept="image/*" capture="environment" hidden onChange={handleUpload}/>
          {cameraReady && <button className="mobile-stop-camera" onClick={stopCamera}>关闭相机</button>}
        </div>
      </div>
      <div className="mobile-scan-foot"><ShieldCheck size={15}/> 扫描卡片主题码后，AI 会识别中央手写的「福」。</div>
    </main>}

    {view === 'result' && <main className="mobile-content mobile-result-page" ref={successRef}>
      {particlesReady && <Particles id="mobile-result-particles" options={{ ...particleOptions, particles: { ...particleOptions.particles, number: { value: 72 }, move: { enable: true, direction: 'top', speed: { min: 0.3, max: 1.1 }, random: true, outModes: { default: 'out' } }, size: { value: { min: 1, max: 4 } } } }} className="mobile-result-particles"/>}
      <div className="mobile-result-back"><button onClick={openScan}><ArrowLeft size={17}/> 再识一次</button></div>
      <div className="mobile-success-stage">
        <div className="mobile-lottie-burst" ref={lottieRef}/><div className="mobile-success-ring ring-one"/><div className="mobile-success-ring ring-two"/><div className="mobile-success-ring ring-three"/>
        <div className="mobile-success-character">福</div><div className="mobile-success-stamp">榕</div><span className="success-star star-one">✦</span><span className="success-star star-two">✧</span>
      </div>
      <div className="mobile-success-copy">
        <span className="mobile-success-kicker"><CheckCircle2 size={15}/> AI识别成功</span>
        <h1>写得真好。</h1>
        <p>你的「福」已被认出，榕城故事正在开启。</p>
        {capturedImage && <div className="mobile-captured-preview"><img src={capturedImage} alt="刚刚识别的手写福字"/><span>你的手写作品</span></div>}
        <div className="mobile-result-theme"><span style={{ background: activeTheme.color }}>{activeTheme.symbol}</span><div><strong>{activeTheme.name}</strong><small>{activeTheme.tagline}</small></div><ChevronRight size={18}/></div>
        <button className="mobile-primary full" onClick={() => openTheme(activeTheme)}>进入文化故事 <ArrowRight size={17}/></button>
        <button className="mobile-outline full" onClick={() => { collectTheme(); goTab('collection'); }}><Stamp size={17}/> 收下这枚福印</button>
        <span className="mobile-recognition-mode">{recognition?.provider === 'doubao' ? '豆包视觉识别' : '演示识别结果'}</span>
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
        <button className="mobile-primary full mobile-collect-cta" onClick={collectTheme}><Stamp size={17}/>{unlocked.includes(activeTheme.id) ? '已收下这枚福印' : '收下这枚福印'}</button>
        <div className="mobile-next-theme"><span>继续探索</span>{themes.filter((theme) => theme.id !== activeTheme.id).slice(0, 2).map((theme) => <button key={theme.id} onClick={() => openTheme(theme)}><span style={{ background: theme.color }}>{theme.symbol}</span>{theme.name}<ChevronRight size={15}/></button>)}</div>
      </>}
    </main>}

    {view === 'collection' && <main className="mobile-content mobile-collection-page">
      <div className="mobile-page-heading"><div><span>YOUR BLESSINGS</span><h1>我的五福</h1></div><div className="mobile-collection-total"><strong>{unlocked.length}<small>/5</small></strong><span>已收集</span></div></div>
      <div className="mobile-collection-progress"><div style={{ width: `${unlocked.length * 20}%` }}/></div>
      <div className="mobile-collection-grid">{themes.map((theme, index) => <button key={theme.id} className={`mobile-collection-card ${unlocked.includes(theme.id) ? 'collected' : ''}`} onClick={() => openTheme(theme)} style={{ '--theme-color': theme.color, '--theme-accent': theme.accent } as CSSProperties}><span className="mobile-collection-index">0{index + 1}</span><div className="mobile-collection-seal">{unlocked.includes(theme.id) ? theme.symbol : <LockKeyhole size={24}/>}</div><strong>{theme.name}</strong><small>{unlocked.includes(theme.id) ? '已收集' : '待解锁'}</small></button>)}</div>
      <div className="mobile-collection-message"><Sparkles size={19}/><div><strong>{unlocked.length === 5 ? '榕城五福，集齐了。' : '每一枚福印，都是一份祝福。'}</strong><span>{unlocked.length === 5 ? '生成你的专属冬至纪念卡。' : `再收集 ${5 - unlocked.length} 枚，完成五福收藏。`}</span></div></div>
      <button className="mobile-primary full" onClick={() => setShowCardModal(true)} disabled={unlocked.length === 0}><Download size={17}/> 生成纪念卡</button>
    </main>}

    {view === 'profile' && <main className="mobile-content mobile-profile-page">
      <div className="mobile-page-heading"><div><span>ABOUT THE PROJECT</span><h1>我的</h1></div><div className="mobile-profile-avatar">福</div></div>
      <section className="mobile-profile-brand"><div className="mobile-profile-seal">榕</div><div><h2>福见榕城</h2><p>智能工程学院冬至数字文化互动</p></div></section>
      <section className="mobile-profile-list">
        <button onClick={() => setShowHowModal(true)}><span><CircleHelp size={18}/> 活动玩法</span><ChevronRight size={17}/></button>
        <button onClick={() => setShowPrintModal(true)}><span><QrCode size={18}/> 实体福卡预览</span><ChevronRight size={17}/></button>
        <button onClick={() => notify(apiStatus?.mock ? '当前为演示模式' : `已连接 ${apiStatus?.model || 'AI 模型'}`)}><span><Settings2 size={18}/> 识别服务状态</span><span className={`mobile-profile-status ${apiStatus?.mock ? 'is-mock' : 'is-live'}`}>{apiStatus?.mock ? '演示模式' : '已连接'}</span></button>
      </section>
      <div className="mobile-profile-footer"><span>福见榕城 · V1.1</span><strong>愿你所写皆成愿，所遇皆是福。</strong></div>
    </main>}

    <nav className="mobile-bottom-nav" aria-label="主导航">{tabs.map(({ id, label, icon: Icon }) => <button key={id} className={activeTab === id ? 'active' : ''} onClick={() => goTab(id)} aria-current={activeTab === id ? 'page' : undefined}><span className="mobile-nav-icon"><Icon size={20} strokeWidth={activeTab === id ? 2.25 : 1.7}/>{id === 'collection' && unlocked.length > 0 && <i>{unlocked.length}</i>}</span><small>{label}</small></button>)}</nav>

    {showPrintModal && <div className="modal-backdrop" onClick={closeModal}><div className="print-modal" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}><button className="modal-close" onClick={closeModal}><X size={18}/></button><div className="section-kicker">PHYSICAL BLESSING CARD</div><h2>实体福卡预览</h2><div className="print-theme-picker">{themes.map((theme) => <button key={theme.id} className={printThemeId === theme.id ? 'active' : ''} onClick={() => setPrintThemeId(theme.id)}>{theme.name}</button>)}</div><div className="physical-card" style={{ '--theme-color': getTheme(printThemeId).color, '--theme-accent': getTheme(printThemeId).accent } as CSSProperties}><div className="physical-card-head"><span>福见榕城 · {getTheme(printThemeId).code}</span><span>INTELLIGENT ENGINEERING</span></div><div className="physical-card-title">{getTheme(printThemeId).name}</div><div className="physical-card-tagline">{getTheme(printThemeId).tagline}</div><div className="physical-card-writing"><span>福</span><small>请在此处亲手写下你的福</small></div><div className="physical-card-bottom"><div><strong>一笔写福 · 一镜识福 · 一城见福</strong><small>智能工程学院冬至主题活动</small></div><QRCodeSVG value={`FUJIAN_FU_CARD:${getTheme(printThemeId).code}`} size={58} level="M" includeMargin={false}/></div></div><div className="print-modal-actions"><button className="btn-primary" onClick={() => window.print()}><Download size={16}/> 打印 / 保存</button><button className="btn-ghost-dark" onClick={closeModal}>关闭</button></div></div></div>}

    {showCardModal && <div className="modal-backdrop" onClick={closeModal}><div className="certificate-modal" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}><button className="modal-close" onClick={closeModal}><X size={18}/></button><div className="certificate" ref={certificateRef}><div className="certificate-topline">FUZHOU · WINTER SOLSTICE · 2026</div><div className="certificate-flower">✿</div><div className="certificate-title">福见榕城</div><div className="certificate-subtitle">我的冬至五福纪念卡</div><div className="certificate-seals">{themes.map((theme) => <div key={theme.id} className={unlocked.includes(theme.id) ? 'seal-collected' : 'seal-empty'}><span>{unlocked.includes(theme.id) ? theme.symbol : '福'}</span><small>{theme.name}</small></div>)}</div><div className="certificate-message">愿你所写皆成愿，所遇皆是福。</div><div className="certificate-footer">智能工程学院 · 福见榕城数字文化体验</div></div><button className="btn-primary full" onClick={downloadCertificate}><Download size={16}/> 保存纪念卡图片</button></div></div>}

    {showHowModal && <div className="modal-backdrop" onClick={closeModal}><div className="how-modal" onClick={(e: MouseEvent<HTMLDivElement>) => e.stopPropagation()}><button className="modal-close" onClick={closeModal}><X size={18}/></button><div className="section-kicker">HOW TO PLAY</div><h2>三步，遇见你的榕城福。</h2><div className="modal-step"><span>01</span><div><strong>亲手写福</strong><p>选择主题福卡，在留白处写下福字。</p></div></div><div className="modal-step"><span>02</span><div><strong>镜头识福</strong><p>扫描卡片，AI 辨认手写内容。</p></div></div><div className="modal-step"><span>03</span><div><strong>收下福气</strong><p>进入文化页面，收集数字福印。</p></div></div><button className="btn-primary full" onClick={() => { closeModal(); openScan(); }}>开始识福 <ArrowRight size={16}/></button></div></div>}

    {toast && <div className="toast-message"><CheckCircle2 size={16}/>{toast}</div>}
  </div>;
}

export default App;
