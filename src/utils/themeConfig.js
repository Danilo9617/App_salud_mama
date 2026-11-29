export function getUserTheme(activeUser = 'Mamá') {
  const isPapa = activeUser === 'Papá';

  if (isPapa) {
    return {
      isPapa: true,
      pageBg: 'bg-gradient-to-b from-[#E7E9ED] via-[#F2F3F5] to-[#EAECEF] text-zinc-900',
      heroSurface:
        'rounded-3xl bg-gradient-to-br from-[#1F242B] via-[#2B323C] to-[#3B434F] text-white shadow-lg shadow-zinc-900/15',
      heroIconBox: 'bg-amber-400/15 border-amber-300/30 text-amber-300',
      heroTitle: 'font-black',
      heroSubtitle: 'Panel personal de salud y bienestar',
      cardSurface: 'rounded-3xl bg-white border border-zinc-200/90 shadow-xs',
      sectionTitle: 'font-extrabold text-zinc-900',
      inputSurface: 'bg-zinc-50/90 text-zinc-900 border-zinc-200 focus:border-[#232931]',
      primaryBtn:
        'bg-[#D97706] hover:bg-[#B45309] border-[#92400E] text-white shadow-amber-900/20',
      primaryBtnHex: '#D97706',
      navSurface: 'bg-white/95 border-t border-zinc-200',
      navActive: 'bg-[#232931] text-white shadow-sm',
      navInactive: 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200/70',
      chartStroke: '#D97706',
      chartBox: 'rounded-2xl bg-gradient-to-b from-amber-50/60 to-white border-zinc-200',
      accentColorHex: '#1F242B'
    };
  }

  return {
    isPapa: false,
    pageBg: 'bg-gradient-to-b from-[#E5E2D5] via-[#EFECE2] to-[#E6E8DD] text-stone-900',
    heroSurface:
      'rounded-[30px] bg-gradient-to-br from-[#234234] via-[#2D5342] to-[#3B624E] text-[#FDFBF7] shadow-lg shadow-stone-900/15',
    heroIconBox: 'bg-white/15 border-white/25 text-white',
    heroTitle: 'font-serif font-bold',
    heroSubtitle: 'Tu cuaderno diario de bienestar',
    cardSurface: 'rounded-[28px] bg-[#FDFBF7] border border-[#DED6C3] shadow-xs',
    sectionTitle: 'font-serif font-bold text-[#234234]',
    inputSurface: 'bg-[#F6F1E6] text-[#234234] border-[#DCD2BC] focus:border-[#2E5A44]',
    primaryBtn:
      'bg-[#1B3B2B] hover:bg-[#142D21] border-[#10241A] text-white shadow-stone-900/20',
    primaryBtnHex: '#1B3B2B',
    navSurface: 'bg-[#FDFBF7]/95 border-t border-[#DED6C3]',
    navActive: 'bg-[#234234] text-[#FDFBF7] shadow-sm',
    navInactive: 'bg-[#EFE9DC] text-stone-700 hover:bg-[#E5DEC9]',
    chartStroke: '#2E5A44',
    chartBox: 'rounded-2xl bg-[#F7F3EA] border-[#E2D9C5]',
    accentColorHex: '#234234'
  };
}