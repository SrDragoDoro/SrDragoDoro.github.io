/* =============================================================================
 * i18n.js — Traducciones del portafolio (ES / EN / 日本語)
 * Los textos en español salen de js/data.js; aquí viven las versiones EN/JA
 * y las cadenas de interfaz (incluidas las del océano).
 * ========================================================================== */
window.I18N = (function () {
  'use strict';

  var KEY = 'portfolio-lang';

  var dict = {
    /* ── Español (interfaz base) ───────────────────────────────────── */
    es: {
      ui: {
        navGames: 'JUEGOS', navApps: 'APPS', navAbout: 'SOBRE MÍ',
        comingSoon: 'PRÓXIMAMENTE', back: '‹ VOLVER',
        navCv: 'CV',
        orbitLabel: 'ÓRBITA', orbitAll: 'TODOS', orbitHint: 'SELECCIONA UN PROYECTO', orbitSelect: 'SELECCIONA CATEGORÍA',
        aboutKicker: 'FICHA DE JUGADOR', techLabel: 'TECNOLOGÍAS', levelLabel: 'Nivel',
        patternsLabel: 'DECISIONES TÉCNICAS', introScroll: 'DESLIZA PARA ENTRAR',
        modalSelect: 'Seleccionar elemento.', modalBack: 'Volver', modalConfirm: 'Confirmar',
        tabInfo: 'INFORMACIÓN', tabArchitecture: 'ARQUITECTURA', tabStatus: 'ESTADO', tabTech: 'TECNOLOGÍAS', tabGallery: 'GALERÍA',
        labelGenre: 'GÉNERO', labelRole: 'ROL', labelYear: 'AÑO', labelStatus: 'ESTADO', labelEngine: 'MOTOR', labelPhase: 'FASE',
        barArchitecture: 'Arquitectura & Sistemas', barGameplay: 'Gameplay & Pulido',
        identityKicker: 'PORTFOLIO • 2026 • ESPAÑA • REMOTO',
        identityLine: 'Juegos, sistemas, shaders y las herramientas que los sostienen.',
        projectOpen: 'Abrir ficha', reelTitle: 'REEL · GAMEPLAY',
        heroProjects: 'Ver proyectos', heroReel: 'Ver reel', heroOcean: 'Entrar al océano', heroScroll: 'SCROLL',
        chapter1: 'CAPÍTULO 01', chapter2: 'CAPÍTULO 02', chapter3: 'CAPÍTULO 03',
        gamesTitle: 'VIDEOJUEGOS', gamesLead: 'Juegos hechos en Unity y Unreal: del remake data-driven al nivel 3D de rescate y al juego de la game jam.',
        creationsTitle: 'CREACIONES', creationsLead: 'Herramientas y sitios que también son proyectos: software de Windows y esta misma web, sin frameworks.',
        aboutTitle: 'SOBRE MÍ', aboutLead: 'Ficha de jugador, stack técnico y canales directos. Descarga el CV, revisa el código o entra al océano.',
        profileKicker: 'PLAYER PROFILE', stackTitle: 'STACK TÉCNICO', stackSub: 'EQUIPA UNA SKIN',
        channelsKicker: 'CANALES', contactTitle: 'HABLEMOS',
        sceneDetails: 'Ver ficha', sceneRepo: 'Repositorio', sceneNext: 'Siguiente',
        linkCode: 'Código', linkRelease: 'Release', linkItch: 'Itch.io', linkLive: 'Ver en vivo',
        actionCv: 'Descargar CV', actionCvSub: 'PDF · 1 página',
        actionGithub: 'GitHub', actionGithubSub: '@SrDragoDoro',
        actionReleases: 'Releases', actionReleasesSub: 'Versiones públicas',
        actionLinkedin: 'LinkedIn', actionLinkedinSub: 'Perfil profesional',
        actionItch: 'Itch.io', actionItchSub: 'Juegos publicados',
        actionCopy: 'Copiar enlace', actionEmail: 'Copiar email',
        footerLine: 'Gameplay & Systems Programmer · Unity 6 · C# · herramientas y shaders.',
        footerOcean: 'EL OCÉANO', footerCv: 'Descargar CV', footerTop: 'Volver arriba',
        footerFine: 'Sr. DragoDoro · Hecho a mano con HTML, CSS y JavaScript.',
        playerClose: 'Cerrar', pendingCapture: 'Gameplay · captura pendiente', closeCard: 'Cerrar ficha',
        galleryTitle: 'GALERÍA', galleryOpen: 'Ampliar captura', galleryPrev: 'Anterior', galleryNext: 'Siguiente',
        copied: 'Copiado: {text}', copyFail: 'No se pudo copiar. Cópialo manualmente.',
        welcomeTitle: 'BIENVENIDO', welcomeContinue: 'CONTINUAR',
        audioPlayer: 'Reproductor de música', audioMute: 'Silenciar todo el audio',
        audioUnmute: 'Activar el audio', audioPrev: 'Canción anterior', audioNext: 'Canción siguiente',
        audioVolume: 'Volumen de la música', audioNoTrack: 'Sin canción', audioLoading: 'Cargando…',
        langTitle: 'SELECCIÓN DE IDIOMA', langHint: '↑ ↓ elegir · Enter confirmar',
        langDialogTitle: 'CONFIRMAR IDIOMA', langConfirm: '¿Confirmar idioma: {lang}?',
        langYes: 'Sí', langNo: 'No'
      },
      ocean: {
        back: '↤ VOLVER AL PORTAFOLIO',
        introDesc: 'Gameplay & Systems Programmer. Proyecto en Unity 6, C#, C++ y shaders. Abierto a nuevas oportunidades.',
        enter: 'Entrar al océano →',
        tips: 'Nada con <b>W A S D</b> · <b>Q/E</b> bajar/subir · <b>Shift</b> rápido · ratón mirar · <b>Esc</b> menú · <b>M</b> sonido · <b>H</b> stats · <b>Rueda</b> siguiente/anterior · <b>1-6 / Numpad</b> ir al proyecto<br>Explora y <b>mira un recuadro</b>; haz <b>clic izquierdo</b> o pulsa <b>F/Enter</b> para abrir el proyecto.',
        projectsBtn: 'Proyectos', listTitle: 'Proyectos', resume: '↺ Seguir explorando',
        linkCode: 'CÓDIGO', linkRelease: 'RELEASE', linkItch: 'ITCH.IO', linkLive: 'VER EN VIVO',
        map: 'MAPA', north: 'N', east: 'E', south: 'S', west: 'O',
        hintOpen: '{name} · a {dist} m · clic izquierdo / F / Enter para abrir',
        hintApproach: 'Acércate a {name} · a {dist} m (radio {r} m)',
        hintNear: 'Proyecto cerca: {name} · míralo o haz clic para abrir',
        hintFar: 'Acércate a {name} para abrir (a {dist} m)',
        hintTravel: 'Yendo a {name}…',
        pauseTitle: 'ABYSSAL GARDEN',
        pauseDiving: 'Sumergiéndose…',
        pauseDive: 'Sumergirse',
        pauseResume: 'Reanudar',
        pauseDetail: 'Detalle',
        pauseLow: 'Bajo', pauseMedium: 'Medio', pauseHigh: 'Alto',
        pauseSwim: 'Nadar', pauseDownUp: 'Bajar / subir', pauseFaster: 'Más rápido', pauseViewpoints: 'Vistas 1-6',
        pauseWheel: 'Rueda: siguiente/anterior proyecto',
        pauseProjectKeys: '1-6 / Numpad: ir al proyecto',
        pauseMenu: 'Menú', pauseMute: 'Sonido', pauseStats: 'Estadísticas',
        pauseControls: 'Mantén para nadar · desliza para dirigir · segundo dedo para ir más rápido',
        pauseChrome: 'Usa Google Chrome para experiencia óptima'
      }
    },

    /* ── English ──────────────────────────────────────────────────── */
    en: {
      ui: {
        navGames: 'GAMES', navApps: 'APPS', navAbout: 'ABOUT ME',
        comingSoon: 'COMING SOON', back: '‹ BACK',
        navCv: 'CV',
        orbitLabel: 'ORBIT', orbitAll: 'ALL', orbitHint: 'SELECT A PROJECT', orbitSelect: 'SELECT CATEGORY',
        aboutKicker: 'PLAYER FILE', techLabel: 'TECHNOLOGIES', levelLabel: 'Level',
        patternsLabel: 'TECHNICAL DECISIONS', introScroll: 'SCROLL TO ENTER',
        modalSelect: 'Select item.', modalBack: 'Back', modalConfirm: 'Confirm',
        tabInfo: 'INFORMATION', tabArchitecture: 'ARCHITECTURE', tabStatus: 'STATUS', tabTech: 'TECHNOLOGIES', tabGallery: 'GALLERY',
        labelGenre: 'GENRE', labelRole: 'ROLE', labelYear: 'YEAR', labelStatus: 'STATUS', labelEngine: 'ENGINE', labelPhase: 'PHASE',
        barArchitecture: 'Architecture & Systems', barGameplay: 'Gameplay & Polish',
        identityKicker: 'PORTFOLIO • 2026 • SPAIN • REMOTE',
        identityLine: 'Games, systems, shaders and the tools behind them.',
        projectOpen: 'Open details', reelTitle: 'REEL · GAMEPLAY',
        heroProjects: 'View projects', heroReel: 'Watch reel', heroOcean: 'Enter the ocean', heroScroll: 'SCROLL',
        chapter1: 'CHAPTER 01', chapter2: 'CHAPTER 02', chapter3: 'CHAPTER 03',
        gamesTitle: 'GAMES', gamesLead: 'Games made in Unity and Unreal: from a data-driven remake to a 3D rescue level and a game-jam game.',
        creationsTitle: 'CREATIONS', creationsLead: 'Tools and sites that are also projects: Windows software and this very site, with no frameworks.',
        aboutTitle: 'ABOUT ME', aboutLead: 'Player card, tech stack and direct channels. Download the CV, check the code or enter the ocean.',
        profileKicker: 'PLAYER PROFILE', stackTitle: 'TECH STACK', stackSub: 'EQUIP A SKIN',
        channelsKicker: 'CHANNELS', contactTitle: "LET'S TALK",
        sceneDetails: 'View details', sceneRepo: 'Repository', sceneNext: 'Next',
        linkCode: 'Code', linkRelease: 'Release', linkItch: 'Itch.io', linkLive: 'Live',
        actionCv: 'Download CV', actionCvSub: 'PDF · 1 page',
        actionGithub: 'GitHub', actionGithubSub: '@SrDragoDoro',
        actionReleases: 'Releases', actionReleasesSub: 'Public versions',
        actionLinkedin: 'LinkedIn', actionLinkedinSub: 'Professional profile',
        actionItch: 'Itch.io', actionItchSub: 'Published games',
        actionCopy: 'Copy link', actionEmail: 'Copy email',
        footerLine: 'Gameplay & Systems Programmer · Unity 6 · C# · tools and shaders.',
        footerOcean: 'THE OCEAN', footerCv: 'Download CV', footerTop: 'Back to top',
        footerFine: 'Sr. DragoDoro · Handmade with HTML, CSS and JavaScript.',
        playerClose: 'Close', pendingCapture: 'Gameplay · capture pending', closeCard: 'Close card',
        galleryTitle: 'GALLERY', galleryOpen: 'Open screenshot', galleryPrev: 'Previous', galleryNext: 'Next',
        copied: 'Copied: {text}', copyFail: 'Could not copy. Copy it manually.',
        welcomeTitle: 'WELCOME', welcomeContinue: 'CONTINUE',
        audioPlayer: 'Music player', audioMute: 'Mute all audio',
        audioUnmute: 'Unmute audio', audioPrev: 'Previous track', audioNext: 'Next track',
        audioVolume: 'Music volume', audioNoTrack: 'No track', audioLoading: 'Loading…',
        langTitle: 'LANGUAGE SELECTION', langHint: '↑ ↓ select · Enter confirm',
        langDialogTitle: 'CONFIRM LANGUAGE', langConfirm: 'Confirm language: {lang}?',
        langYes: 'Yes', langNo: 'No'
      },
      profile: {
        tagline: 'I program the whole game —logic, systems, shaders and interface— and the tools around it.',
        location: 'Spain · Available remotely',
        availability: 'Open to new opportunities',
        bio: 'I started with games and ended up also writing the tools I use to make them. I care about the whole project: the logic that runs, the interface people understand at first glance, and code another person can continue.',
        note: 'Unity 6 · C# · .NET · Shaders · Git'
      },
      stats: ['Public repos', 'Years coding', 'Releases', 'Languages'],
      contact: {
        lead: 'Have a game, prototype, tool or system that needs order? Reach me through any of these channels.',
        note: 'I usually reply within 48 h.'
      },
      projects: {
        rescatadoros: {
          status: 'FINAL PROJECT · UNREAL',
          genre: '3D adventure',
          role: 'Gameplay, systems and editor tools',
          patterns: [
            '3D level with dynamic lighting and post-processing',
            'StateTree gameplay for exploration and rescue',
            'UMG HUD and results screen'
          ],
          summary: 'A 3D rescue adventure: explore a jungle temple, find the hidden Doros and bring them home.',
          description: 'Final project in Unreal Engine 5.8. A 3D level with dynamic lighting, vegetation, animated characters and collectibles spread across the map. The HUD tracks the Doros found (0/12) and the results screen sums up time, attempts, achievements and rescues. The repository includes custom C++ modules and two editor tools: AnimGraphInspector and LevelAudioTool.'
        },
        bookworm: {
          status: 'IN DEVELOPMENT',
          genre: 'Puzzle / word game',
          role: 'Programming and combat systems',
          patterns: [
            'State machine for turns, combat and navigation',
            'ScriptableObjects for enemies, items and modifiers',
            '2D Tilemap for the board and page reading'
          ],
          summary: 'A playable Spanish remake of the 2007 classic: menu, map, tutorial and word battles on a letter-board.',
          description: 'A full rebuild of the Bookworm Adventures loop: pick letters, form words, and each word attacks or heals based on the battle state. All text, dialogue and readable books are translated into Spanish and centralised in a word file.'
        },
        doros: {
          status: 'FINAL COURSE PROJECT',
          genre: '2D platformer',
          role: 'Programming, camera and audio',
          patterns: [
            'Input System action maps for decoupled controls',
            'Cinemachine for camera follow and bounds',
            'Gameplay logic separated from scene composition'
          ],
          summary: 'A 2D game with a cinematic camera, action-map input, animated sprites and audio. The first one I took from brief to build.',
          description: 'Final project for the Programming Fundamentals course. This is where I learned to separate gameplay logic from scene composition, use Cinemachine for the camera, and read compiler errors as messages instead of mysteries.'
        },
        oopsmeinfecto: {
          status: 'GAME JAM',
          genre: 'Arcade / game jam',
          role: 'Prototyping, mechanics and build',
          patterns: [
            'Rapid prototyping and minimum viable scope',
            'Playable build within the deadline',
            'Mechanics iteration during the jam'
          ],
          summary: 'My latest project: a game made in a game jam, from concept to playable build within the time limit.',
          description: 'A team game-jam project. The goal: close a playable idea in a few days — concept, mechanics, placeholder art and build — and make it ready for anyone to try. The code lives in the team shared repository.'
        },
        cursorrotator: {
          status: 'PUBLISHED · v2.5.2',
          genre: 'Desktop utility',
          role: 'Windows app and particle engine',
          patterns: [
            'Global mouse hook with idle hibernation',
            'PerMonitorV2 manifest for real 1:1 coordinates',
            'Single-file self-contained release'
          ],
          summary: 'A desktop app that installs cursor packs and rotates them automatically, with click-reactive trails and effects.',
          description: 'A native Windows tool that installs cursor packs in one click and switches them by interval, at fixed times or at random. On top, a particle-trail engine draws over other windows without privileges, with real coordinates across multiple monitors and different DPI.'
        },
        portfolio: {
          status: 'LIVE',
          genre: 'Website / experience',
          role: 'Design and front-end programming',
          patterns: [
            'Vanilla JavaScript: zero dependencies',
            'Canvas 2D for the world, cube and particles',
            'Single data file for all content'
          ],
          summary: 'The site you are looking at: Geometry Dash-style HUD, custom cube physics, theatre curtain and all content in a single data file.',
          description: 'A static site with no build or dependencies. The background and cube are drawn on a canvas with custom physics, SFX are synthesised with the Web Audio API, and all content lives in one data file so it can be edited without touching the code.'
        }
      },
      skills: {
        csharp: { levelLabel: 'Advanced', text: 'Main language for gameplay and tools. I use it for game loops, UI, editor scripts, tests and .NET desktop apps.' },
        unity: { levelLabel: 'Advanced', text: 'Primary engine. I work with URP 2D, Input System, 2D Tilemap, Cinemachine, ScriptableObjects and custom ShaderLab/HLSL shaders.' },
        cpp: { levelLabel: 'Intermediate', text: 'Grounding in memory, data structures and what an engine does underneath. Applied in simulation exercises and low-level prototypes.' },
        unreal: { levelLabel: 'Exploring', text: 'Learning project structure, Blueprints and the basics of C++ in Unreal. An open study line, not my daily engine.' },
        godot: { levelLabel: 'Exploring', text: 'Small GDScript prototypes to compare workflows and see what a lightweight engine offers versus Unity.' },
        shaders: { levelLabel: 'Intermediate', text: 'Visual effects in URP 2D: dissolves, outlines, distortion and materials that react to gameplay without hurting readability.' },
        git: { levelLabel: 'Advanced', text: 'Feature branches, readable commits, tagged releases and CI. Every repo includes a handover doc so work can continue without prior context.' },
        fisica: { levelLabel: 'Intermediate', text: 'Motion with acceleration, collisions, steering behaviours and state machines for enemies. The part that makes a system feel alive.' }
      },
      ocean: {
        back: '↤ BACK TO PORTFOLIO',
        introDesc: 'Gameplay & Systems Programmer. Projects in Unity 6, C#, C++ and shaders. Open to new opportunities.',
        enter: 'Enter the ocean →',
        tips: 'Swim with <b>W A S D</b> · <b>Q/E</b> down/up · <b>Shift</b> fast · mouse to look · <b>Esc</b> menu · <b>M</b> sound · <b>H</b> stats · <b>Wheel</b> next/previous · <b>1-6 / Numpad</b> go to project<br>Explore and <b>look at a preview box</b>; <b>left click</b> or press <b>F/Enter</b> to open the project.',
        projectsBtn: 'Projects', listTitle: 'Projects', resume: '↺ Keep exploring',
        linkCode: 'CODE', linkRelease: 'RELEASE', linkItch: 'ITCH.IO', linkLive: 'LIVE',
        map: 'MAP', north: 'N', east: 'E', south: 'S', west: 'W',
        hintOpen: '{name} · {dist} m away · left click / F / Enter to open',
        hintApproach: 'Get closer to {name} · {dist} m away (radius {r} m)',
        hintNear: 'Project nearby: {name} · look or click to open',
        hintFar: 'Get closer to {name} to open ({dist} m away)',
        hintTravel: 'Heading to {name}…',
        pauseTitle: 'ABYSSAL GARDEN',
        pauseDiving: 'Diving…',
        pauseDive: 'Dive in',
        pauseResume: 'Resume',
        pauseDetail: 'Detail',
        pauseLow: 'Low', pauseMedium: 'Medium', pauseHigh: 'High',
        pauseSwim: 'Swim', pauseDownUp: 'Down / up', pauseFaster: 'Faster', pauseViewpoints: 'Viewpoints 1-6',
        pauseWheel: 'Wheel: next / previous project',
        pauseProjectKeys: '1-6 / Numpad: go to project',
        pauseMenu: 'Menu', pauseMute: 'Sound', pauseStats: 'Stats',
        pauseControls: 'Hold to swim forward · slide to steer · second finger to go faster',
        pauseChrome: 'Use Google Chrome for optimal experience'
      }
    },

    /* ── 日本語 ───────────────────────────────────────────────────── */
    ja: {
      ui: {
        navGames: 'ゲーム', navApps: 'アプリ', navAbout: '自己紹介',
        comingSoon: '近日公開', back: '‹ 戻る',
        navCv: 'CV',
        orbitLabel: '軌道', orbitAll: 'すべて', orbitHint: 'プロジェクトを選択', orbitSelect: 'カテゴリを選択',
        aboutKicker: 'プレイヤーファイル', techLabel: '技術', levelLabel: 'レベル',
        patternsLabel: '技術的な決定', introScroll: 'スクロールして入る',
        modalSelect: '項目を選択。', modalBack: '戻る', modalConfirm: '決定',
        tabInfo: '情報', tabArchitecture: 'アーキテクチャ', tabStatus: '状態', tabTech: '技術', tabGallery: 'ギャラリー',
        labelGenre: 'ジャンル', labelRole: '役割', labelYear: '年', labelStatus: '状態', labelEngine: 'エンジン', labelPhase: 'フェーズ',
        barArchitecture: 'アーキテクチャ＆システム', barGameplay: 'ゲームプレイ＆ポリッシュ',
        identityKicker: 'ポートフォリオ • 2026 • スペイン • リモート',
        identityLine: 'ゲーム、システム、シェーダー、そしてそれを支えるツール。',
        projectOpen: '詳細を開く', reelTitle: 'リール · ゲームプレイ',
        heroProjects: 'プロジェクトを見る', heroReel: 'リールを見る', heroOcean: '海へ入る', heroScroll: 'スクロール',
        chapter1: '第01章', chapter2: '第02章', chapter3: '第03章',
        gamesTitle: 'ゲーム', gamesLead: 'UnityとUnrealで制作したゲーム。データ駆動のリメイクから3Dレスキューレベル、ゲームジャム作品まで。',
        creationsTitle: '作品', creationsLead: 'ツールやサイトもプロジェクト。Windowsソフトと、このサイト自体をフレームワークなしで制作しています。',
        aboutTitle: '自己紹介', aboutLead: 'プレイヤー情報、技術スタック、連絡先。CVをダウンロードし、コードを見るか、海へ入りましょう。',
        profileKicker: 'プレイヤープロフィール', stackTitle: '技術スタック', stackSub: 'スキンを装備',
        channelsKicker: 'チャネル', contactTitle: 'お話ししましょう',
        sceneDetails: '詳細を見る', sceneRepo: 'リポジトリ', sceneNext: '次へ',
        linkCode: 'コード', linkRelease: 'リリース', linkItch: 'Itch.io', linkLive: 'ライブ',
        actionCv: 'CVをダウンロード', actionCvSub: 'PDF · 1ページ',
        actionGithub: 'GitHub', actionGithubSub: '@SrDragoDoro',
        actionReleases: 'リリース', actionReleasesSub: '公開バージョン',
        actionLinkedin: 'LinkedIn', actionLinkedinSub: 'プロフィール',
        actionItch: 'Itch.io', actionItchSub: '公開ゲーム',
        actionCopy: 'リンクをコピー', actionEmail: 'メールをコピー',
        footerLine: 'ゲームプレイ＆システムプログラマー · Unity 6 · C# · ツールとシェーダー',
        footerOcean: '海', footerCv: 'CVをダウンロード', footerTop: 'トップへ',
        footerFine: 'Sr. DragoDoro · HTML、CSS、JavaScriptで手作り。',
        playerClose: '閉じる', pendingCapture: 'ゲームプレイ · キャプチャ準備中', closeCard: 'カードを閉じる',
        galleryTitle: 'ギャラリー', galleryOpen: 'スクリーンショットを拡大', galleryPrev: '前へ', galleryNext: '次へ',
        copied: 'コピーしました: {text}', copyFail: 'コピーできませんでした。手動でコピーしてください。',
        welcomeTitle: 'ようこそ', welcomeContinue: '続ける',
        audioPlayer: '音楽プレーヤー', audioMute: 'すべての音を消す',
        audioUnmute: '音を出す', audioPrev: '前の曲', audioNext: '次の曲',
        audioVolume: '音楽の音量', audioNoTrack: '曲がありません', audioLoading: '読み込み中…',
        langTitle: 'LANGUAGE SELECTION', langHint: '↑ ↓ 選択 · Enter 決定',
        langDialogTitle: '言語の確認', langConfirm: '言語を{lang}に設定しますか？',
        langYes: 'はい', langNo: 'いいえ'
      },
      profile: {
        tagline: 'ゲーム全体——ロジック、システム、シェーダー、UI——と、それを支えるツールまでプログラムします。',
        location: 'スペイン · リモート可',
        availability: '新しい機会を歓迎',
        bio: 'ゲームから始まり、制作に使うツールまで書くようになりました。動くロジック、一目で伝わるUI、他の人が続けられるコード。プロジェクト全体を大切にしています。',
        note: 'Unity 6 · C# · .NET · シェーダー · Git'
      },
      stats: ['公開リポジトリ', 'プログラミング歴', 'リリース', '言語'],
      contact: {
        lead: 'ゲーム、プロトタイプ、ツール、整理が必要なシステムはありませんか？以下のチャネルからご連絡ください。',
        note: '通常48時間以内に返信します。'
      },
      projects: {
        rescatadoros: {
          status: '最終プロジェクト · Unreal',
          genre: '3Dアドベンチャー',
          role: 'ゲームプレイ、システム、エディタツール',
          patterns: [
            '動的照明とポストプロセスを備えた3Dレベル',
            '探索と救助のためのStateTreeゲームプレイ',
            'UMGのHUDとリザルト画面'
          ],
          summary: 'ジャングルの神殿を探索し、隠れたドロスを見つけて家に帰す3Dレスキューアドベンチャー。',
          description: 'Unreal Engine 5.8での最終プロジェクト。動的照明、植生、アニメーションするキャラクター、マップに散らばるコレクティブルを備えた3Dレベル。HUDが見つけたドロス数（0/12）を表示し、リザルト画面で時間、挑戦回数、実績、救助数をまとめます。リポジトリには独自のC++モジュールと、AnimGraphInspectorとLevelAudioToolという2つのエディタツールも含まれています。'
        },
        bookworm: {
          status: '開発中',
          genre: 'パズル / 単語ゲーム',
          role: 'プログラミングと戦闘システム',
          patterns: [
            'ターン、戦闘、移動のステートマシン',
            '敵、アイテム、修飾子のScriptableObjects',
            '盤面とページ閲覧の2D Tilemap'
          ],
          summary: '2007年の名作をスペイン語で遊べるリメイク。メニュー、マップ、チュートリアル、文字盤を使った単語バトルを収録。',
          description: 'Bookworm Adventuresのループを一から再構築。文字盤から文字を選び、単語を作ると、戦闘状態に応じて攻撃または回復します。テキスト、会話、読める本はすべてスペイン語に翻訳され、単語ファイルに集約されています。'
        },
        doros: {
          status: 'コース最終課題',
          genre: '2Dプラットフォーマー',
          role: 'プログラミング、カメラ、オーディオ',
          patterns: [
            'Input Systemのアクションマップで入力分離',
            'Cinemachineによるカメラ追従と制限',
            'ゲームプレイロジックとシーン構成の分離'
          ],
          summary: 'シネマティックカメラ、アクションマップ入力、アニメーションスプライト、オーディオを備えた2Dゲーム。初めて企画からビルドまで通した作品です。',
          description: 'プログラミング基礎コースの最終課題。ゲームプレイのロジックとシーン構成を分離し、カメラにCinemachineを使い、コンパイルエラーを謎ではなくメッセージとして読むことを学んだ地点です。'
        },
        oopsmeinfecto: {
          status: 'ゲームジャム',
          genre: 'アーケード / ゲームジャム',
          role: 'プロトタイピング、メカニクス、ビルド',
          patterns: [
            '迅速なプロトタイピングと最小限のスコープ',
            '期限内のプレイアブルビルド',
            'ゲームジャム中のメカニクス反復'
          ],
          summary: '最新プロジェクト。ゲームジャムでコンセプトからプレイ可能なビルドまでを制限時間内に仕上げたゲームです。',
          description: 'チームでのゲームジャム作品。数日で遊べるアイデアを形にすることを目標に、コンセプト、メカニクス、仮アート、ビルドをまとめ、誰でも試せる状態にしました。コードはチーム共有リポジトリにあります。'
        },
        cursorrotator: {
          status: '公開 · v2.5.2',
          genre: 'デスクトップユーティリティ',
          role: 'Windowsアプリとパーティクルエンジン',
          patterns: [
            'アイドル時休眠付きのグローバルマウスフック',
            '実座標1:1のPerMonitorV2マニフェスト',
            '単一ファイルの自己完結リリース'
          ],
          summary: 'カーソルパックを導入し、自動で切り替えるデスクトップアプリ。クリックに反応する残像とエフェクト付き。',
          description: 'ワンクリックでカーソルパックを導入し、間隔・指定時刻・ランダムで切り替えるWindowsネイティブツール。さらに、権限なしで他ウィンドウ上に描画するパーティクル残像エンジンを搭載し、複数モニターや異なるDPIでも実際の座標で動作します。'
        },
        portfolio: {
          status: '公開中',
          genre: 'ウェブサイト / 体験',
          role: 'デザインとフロントエンドプログラミング',
          patterns: [
            'バニラJavaScript：依存ゼロ',
            'ワールド、キューブ、パーティクルのCanvas 2D',
            '全コンテンツを1つのデータファイルに集約'
          ],
          summary: 'いま見ているこのサイト。Geometry Dash風HUD、独自のキューブ物理、劇場の幕、すべてのコンテンツを1つのデータファイルにまとめています。',
          description: 'ビルドも依存もない静的サイト。背景とキューブは独自物理でCanvasに描画し、効果音はWeb Audio APIで合成。コンテンツはすべて1つのデータファイルにあり、コードを触らず編集できます。'
        }
      },
      skills: {
        csharp: { levelLabel: '上級', text: 'ゲームプレイとツールの主力言語。ゲームループ、UI、エディタスクリプト、テスト、.NETデスクトップアプリに使います。' },
        unity: { levelLabel: '上級', text: 'メインエンジン。URP 2D、Input System、2D Tilemap、Cinemachine、ScriptableObjects、独自のShaderLab/HLSLシェーダーを扱います。' },
        cpp: { levelLabel: '中級', text: 'メモリ、データ構造、エンジン内部の仕組みを理解するための基礎。シミュレーション演習や低レベルプロトタイプに活用しています。' },
        unreal: { levelLabel: '探索中', text: 'プロジェクト構成、Blueprint、UnrealでのC++の基礎を学習中。学習中の分野で、日常使いのエンジンではありません。' },
        godot: { levelLabel: '探索中', text: '小規模なGDScriptプロトタイプでワークフローを比較し、軽量エンジンがUnityと比べて何を提供するかを探っています。' },
        shaders: { levelLabel: '中級', text: 'URP 2Dの視覚効果。ディゾルブ、アウトライン、歪み、可読性を損なわずゲームプレイに反応するマテリアル。' },
        git: { levelLabel: '上級', text: '機能ブランチ、読みやすいコミット、タグ付きリリース、CI。各リポジトリには引き継ぎ資料があり、前提知識なしで作業を続けられます。' },
        fisica: { levelLabel: '中級', text: '加速度のある移動、衝突、ステアリング行動、敵のステートマシン。システムを生きているように感じさせる部分です。' }
      },
      ocean: {
        back: '↤ ポートフォリオへ戻る',
        introDesc: 'ゲームプレイ＆システムプログラマー。Unity 6、C#、C++、シェーダーでの制作。新しい機会を歓迎します。',
        enter: '海へ入る →',
        tips: '<b>W A S D</b> で泳ぐ · <b>Q/E</b> 上下 · <b>Shift</b> 加速 · マウスで視点 · <b>Esc</b> メニュー · <b>M</b> サウンド · <b>H</b> 統計 · <b>ホイール</b> 次/前 · <b>1-6 / テンキー</b> プロジェクトへ<br>探索して<b>プレビュー枠を見つめ</b>、<b>左クリック</b>または<b>F/Enter</b>でプロジェクトを開きます。',
        projectsBtn: 'プロジェクト', listTitle: 'プロジェクト', resume: '↺ 探索を続ける',
        linkCode: 'コード', linkRelease: 'リリース', linkItch: 'ITCH.IO', linkLive: 'ライブ',
        map: 'マップ', north: '北', east: '東', south: '南', west: '西',
        hintOpen: '{name} · {dist} m · 左クリック / F / Enter で開く',
        hintApproach: '{name}に近づいてください · {dist} m（範囲 {r} m）',
        hintNear: '近くにプロジェクト: {name} · 見るかクリックで開く',
        hintFar: '{name}に近づくと開けます（{dist} m）',
        hintTravel: '{name}へ移動中…',
        pauseTitle: 'ABYSSAL GARDEN',
        pauseDiving: '潜水中…',
        pauseDive: '海へ入る',
        pauseResume: '再開',
        pauseDetail: '詳細',
        pauseLow: '低', pauseMedium: '中', pauseHigh: '高',
        pauseSwim: '泳ぐ', pauseDownUp: '上下', pauseFaster: '加速', pauseViewpoints: '視点 1-6',
        pauseWheel: 'ホイール: 次/前のプロジェクト',
        pauseProjectKeys: '1-6 / テンキー: プロジェクトへ',
        pauseMenu: 'メニュー', pauseMute: 'サウンド', pauseStats: '統計',
        pauseControls: '長押しで前進 · スライドで視点変更 · 二本指で加速',
        pauseChrome: 'Google Chrome の使用を推奨'
      }
    }
  };

  function storedLang() {
    try {
      var q = new URLSearchParams(window.location.search).get('lang');
      if (dict[q]) { saveLang(q); return q; }
    } catch (e) {}
    try {
      var v = localStorage.getItem(KEY);
      if (dict[v]) return v;
    } catch (e) {}
    try {
      var nav = (navigator.language || navigator.userLanguage || '').toLowerCase();
      if (nav.indexOf('ja') === 0) return 'ja';
      if (nav.indexOf('en') === 0) return 'en';
    } catch (e) {}
    return 'es';
  }
  function saveLang(l) {
    try { localStorage.setItem(KEY, l); } catch (e) {}
  }
  function pick(base) {
    var lang = storedLang();
    var d = dict[lang] || dict.es;
    return (d && d[base]) || (dict.es[base]) || null;
  }
  function ui(lang, key, fallback) {
    var d = dict[lang] || dict.es;
    var v = d.ui && d.ui[key];
    if (v == null) v = dict.es.ui[key];
    return v == null ? (fallback || '') : v;
  }
  function profile(lang, key, fallback) {
    var d = dict[lang];
    var v = d && d.profile && d.profile[key];
    return v == null ? (fallback || '') : v;
  }
  function contact(lang, key, fallback) {
    var d = dict[lang];
    var v = d && d.contact && d.contact[key];
    return v == null ? (fallback || '') : v;
  }
  function stat(lang, index, fallback) {
    var d = dict[lang];
    var v = d && d.stats && d.stats[index];
    return v == null ? (fallback || '') : v;
  }
  function field(lang, group, id, key, fallback) {
    var d = dict[lang];
    var g = d && d[group];
    var item = g && g[id];
    var v = item && item[key];
    return v == null ? (fallback || '') : v;
  }
  function ocean(lang, key, fallback) {
    var d = dict[lang] || dict.es;
    var v = d.ocean && d.ocean[key];
    if (v == null) v = dict.es.ocean[key];
    return v == null ? (fallback || '') : v;
  }

  return {
    dict: dict,
    langs: ['es', 'en', 'ja'],
    labels: { es: 'ES', en: 'EN', ja: '日本語' },
    getLang: storedLang,
    setLang: saveLang,
    ui: ui,
    profile: profile,
    contact: contact,
    stat: stat,
    field: field,
    ocean: ocean,
    pick: pick
  };
})();
