const emblems=[
 '<circle cx="14" cy="13" r="8.5"/><path d="m20 20 8 8M9 12q1-4 5-4"/>',
 '<circle cx="11" cy="11" r="6.5"/><path d="M16 16 28 28m-7-7 4-4m0 8 3-3"/>',
 '<path d="M5 12 11 5h10l6 7-11 16ZM5 12h22M11 5l5 7 5-7m-5 7v15"/>',
 '<path d="M5 22h22c-7-6 1-15-11-16C4 7 12 16 5 22Zm8 4q3 5 6 0M16 3v3"/>',
 '<path d="M8 11h16l-2 14H10ZM6 11h20M12 7a4 4 0 0 1 8 0M9 28h14M16 15v6m-3-3h6"/>',
 '<rect x="7" y="7" width="18" height="18" rx="3"/><path d="M3 12h4M3 19h4m18-7h4m-4 7h4M12 3v4m7-4v4m-7 18v4m7-4v4M16 11l4 5-4 5-4-5Z"/>',
 '<path d="M6 25 4 13Q6 2 18 5q12 4 8 14c-3 8-15 4-13-2s9-3 6 1M6 25l10 3 1-4"/>',
 '<path d="M16 4 3 26h26ZM2 14l14 4 12-8M16 18l13-2m-13 2 13 4"/>',
 '<path d="m5 23-2-14 8 6 5-11 5 11 8-6-2 14ZM6 27h20M16 17v2"/>'
];
export function itemIcon(tool){
  if(!tool)return '';
  const tint=(tool.role*39+tool.round*23)%360;
  return '<svg class="ring-item" viewBox="0 0 32 32" aria-hidden="true" width="24" height="24" fill="none" style="--item-color:hsl('+tint+' 88% 74%)" stroke="hsl('+tint+' 88% 74%)" stroke-width="2.45" stroke-linecap="round" stroke-linejoin="round">'+emblems[tool.role]+'</svg>';
}
