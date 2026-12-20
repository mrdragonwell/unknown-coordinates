// Interactive 2D Illustrated Zone Map (Facility 2-Layer Cross-Section vs Disconnected Angel Grove Surface)

export function renderZoneMapModal(container, state, data, portraits, onSelectZone) {
  let activeTab = data.zones.find((z) => z.id === state.activeZoneId)?.group === 'surface_angel_grove'
    ? 'surface'
    : 'facility';

  const draw = () => {
    const livingZones = data.zones.filter((z) => z.group === 'facility_living');
    const containZones = data.zones.filter((z) => z.group === 'facility_containment');
    const surfaceZones = data.zones.filter((z) => z.group === 'surface_angel_grove');

    const occupantsOf = (zoneId) => Object.values(state.npcs).filter((n) => n.zone === zoneId && !(n.id === 'jason' && n.sedated));

    const renderNode = (z) => {
      const occs = occupantsOf(z.id);
      const isCurrent = state.activeZoneId === z.id;
      const occHtml = occs.length > 0
        ? occs.map((n) => {
          const pKey = n.id === 'justin' ? (z.persona === 'justin' ? 'justin_surface' : 'justin_molong') : n.id;
          const label = n.id === 'justin' ? (z.persona === 'justin' ? 'Justin' : '墨龙') : n.shortName;
          return `<span class="map-occ-chip"><img src="${portraits[pKey]?.neutral || ''}" alt="">${label}</span>`;
        }).join('')
        : '<span class="parch-sub">暂无人</span>';

      return `<button type="button" class="map-node ${isCurrent ? 'current' : ''}" data-zone-id="${z.id}">
        <span class="map-node-title">${z.name}</span>
        <span class="map-node-occ">${occHtml}</span>
      </button>`;
    };

    const boardHtml = activeTab === 'facility'
      ? `<div class="map-canvas-board map-board-facility">
          <div class="map-layer-divider">▲ 上层 · 生活层（无窗人工光照）</div>
          <div class="map-nodes-grid">${livingZones.map(renderNode).join('')}</div>
          <div class="map-layer-divider">▼ 下层 · 收容层与权限区</div>
          <div class="map-nodes-grid">${containZones.map(renderNode).join('')}</div>
        </div>
        <div class="map-note">坐标不明：秘密设施与天使林属于隔离的两组区域，系统不显示两者之间的距离、方位或通道路径。点选任意区域直接进入 2D 场景。</div>`
      : `<div class="map-canvas-board map-board-surface">
          <div class="map-layer-divider">☀ 天使林 · 地上线（Justin 身份活动）</div>
          <div class="map-nodes-grid">${surfaceZones.map(renderNode).join('')}</div>
        </div>
        <div class="map-note">当前切换至天使林地上视角：Justin（30岁成年男性）以科技/IP 律师与天使林武道馆赞助人身份活动。与秘密设施之间永不显示距离与路线。</div>`;

    container.innerHTML = `
      <div class="tab-bar">
        <button type="button" class="tab-btn ${activeTab === 'facility' ? 'active' : ''}" data-tab="facility">秘密设施（两层）</button>
        <button type="button" class="tab-btn ${activeTab === 'surface' ? 'active' : ''}" data-tab="surface">天使林 · 地上线</button>
      </div>
      ${boardHtml}
    `;

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        draw();
      });
    });

    container.querySelectorAll('[data-zone-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        onSelectZone(btn.dataset.zoneId);
      });
    });
  };

  draw();
}
