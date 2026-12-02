export function getUserTheme(activeUser = 'Mamá') {
  const isPapa = activeUser === 'Papá';

  if (isPapa) {
    return {
      isPapa: true,
      themeAttr: 'papa',
      pageBg: 'bg-[#e9ecf0] text-[#171c22]',
      heroSurface: 'rounded-2xl bg-[#1e293b] text-white border border-[#0f172a] shadow-sm',
      heroIconBox: 'bg-white/10 border-white/20 text-amber-300',
      heroTitle: 'font-bold',
      heroSubtitle: 'Registro de tensión y glucosa',
      cardSurface: 'rounded-2xl bg-white border border-[#c5cdd8] shadow-xs',
      sectionTitle: 'font-bold text-[#171c22]',
      inputSurface: 'bg-[#f4f6f9] text-[#171c22] border-[#c5cdd8] focus:border-[#1e293b]',
      primaryBtn: 'bg-[#b45309] hover:bg-[#92400e] border-[#78350f] text-white',
      primaryBtnHex: '#b45309',
      navSurface: 'bg-white border-t border-[#c5cdd8]',
      navActive: 'bg-[#1e293b] text-white',
      navInactive: 'bg-[#edf0f4] text-[#171c22] hover:bg-[#e2e7ee]',
      chartStroke: '#b45309',
      chartBox: 'rounded-2xl bg-[#f8fafc] border-[#c5cdd8]',
      accentColorHex: '#1e293b'
    };
  }

  return {
    isPapa: false,
    themeAttr: 'mama',
    pageBg: 'bg-[#efe8d8] text-[#1d2b24]',
    heroSurface: 'rounded-2xl bg-[#1f4d3a] text-[#fcfaf5] border border-[#16382a] shadow-sm',
    heroIconBox: 'bg-white/10 border-white/20 text-amber-200',
    heroTitle: 'font-serif font-bold',
    heroSubtitle: 'Control diario de salud en casa',
    cardSurface: 'rounded-2xl bg-[#fcfaf5] border border-[#cfc3aa] shadow-xs',
    sectionTitle: 'font-serif font-bold text-[#1f4d3a]',
    inputSurface: 'bg-[#f5efe2] text-[#1d2b24] border-[#cfc3aa] focus:border-[#1f4d3a]',
    primaryBtn: 'bg-[#1f4d3a] hover:bg-[#16382a] border-[#10291e] text-white',
    primaryBtnHex: '#1f4d3a',
    navSurface: 'bg-[#fcfaf5] border-t border-[#cfc3aa]',
    navActive: 'bg-[#1f4d3a] text-[#fcfaf5]',
    navInactive: 'bg-[#e5dcc8] text-[#1d2b24] hover:bg-[#d9cea7]',
    chartStroke: '#1f4d3a',
    chartBox: 'rounded-2xl bg-[#f5efe2] border-[#cfc3aa]',
    accentColorHex: '#1f4d3a'
  };
}