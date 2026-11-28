export function getUserTheme(activeUser = 'Mamá') {
    const isPapa = activeUser === 'Papá';
  
    if (isPapa) {
      return {
        isPapa: true,
        // Fondo general azul hielo limpio
        pageBg: 'bg-gradient-to-b from-sky-100/70 via-slate-50 to-blue-50/40 text-slate-900',
        // Tarjeta hero superior estilo marino moderno
        heroGradient: 'bg-gradient-to-br from-slate-900 via-blue-900 to-cyan-700 text-white shadow-lg shadow-blue-900/15',
        heroSubtext: 'text-cyan-200',
        heroBadge: 'bg-white/15 text-white border border-white/25 backdrop-blur-xs',
        // Selector de usuario
        selectorActive: 'bg-gradient-to-r from-blue-700 to-cyan-600 text-white shadow-md scale-[1.01]',
        // Acentos principales
        accentText: 'text-blue-900',
        accentSoftBg: 'bg-blue-50 text-blue-800 border-blue-200',
        accentIconBox: 'bg-blue-100/80 text-blue-700',
        cardGradient: 'bg-gradient-to-br from-blue-50/90 to-cyan-50/50 border-blue-200/80',
        moodSelected: 'border-blue-600 bg-blue-50/90 text-blue-950 font-extrabold shadow-xs',
        inputFocus: 'focus:border-blue-600',
        primaryBtn: 'bg-gradient-to-r from-blue-700 via-blue-600 to-cyan-600 hover:from-blue-800 hover:to-cyan-700 shadow-blue-600/20',
        pillActive: 'bg-blue-700 text-white shadow-xs',
        badgeCount: 'bg-blue-100/80 text-blue-900'
      };
    }
  
    // Tema Mamá: Botánico & Terracota Cálido (sin rosado, luminoso y elegante)
    return {
      isPapa: false,
      pageBg: 'bg-gradient-to-b from-amber-100/60 via-orange-50/30 to-emerald-50/40 text-stone-900',
      heroGradient: 'bg-gradient-to-br from-emerald-900 via-teal-800 to-amber-700 text-white shadow-lg shadow-teal-900/15',
      heroSubtext: 'text-amber-200',
      heroBadge: 'bg-white/15 text-white border border-white/25 backdrop-blur-xs',
      selectorActive: 'bg-gradient-to-r from-emerald-700 to-teal-600 text-white shadow-md scale-[1.01]',
      accentText: 'text-emerald-950',
      accentSoftBg: 'bg-amber-50 text-amber-900 border-amber-200',
      accentIconBox: 'bg-emerald-100/80 text-emerald-800',
      cardGradient: 'bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-emerald-50/50 border-amber-200/80',
      moodSelected: 'border-emerald-700 bg-emerald-50/90 text-emerald-950 font-extrabold shadow-xs',
      inputFocus: 'focus:border-emerald-700',
      primaryBtn: 'bg-gradient-to-r from-emerald-700 via-teal-700 to-amber-600 hover:from-emerald-800 hover:to-amber-700 shadow-emerald-700/20',
      pillActive: 'bg-emerald-700 text-white shadow-xs',
      badgeCount: 'bg-amber-100/90 text-amber-950'
    };
  }