(() => {
  const form = document.getElementById("order-form");
  if (!form) return;

  const cfg = JSON.parse(form.dataset.config);
  const { games, modes, extras, currency } = cfg;
  let pre = cfg.values; // restores selections after a failed submit (one-shot)

  const f = form.elements;
  const estimate = document.getElementById("estimate");
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency });

  const fill = (select, items, selected) => {
    select.replaceChildren(...items.map((v) => new Option(v, v, false, v === selected)));
  };

  function onGame() {
    const g = games[f.game.value];
    fill(f.region, g.regions, pre.region);
    fill(f.currentRank, g.ranks.slice(0, -1).map((r) => r.name), pre.currentRank);
    onFrom();
  }

  function onFrom() {
    const g = games[f.game.value];
    const start = g.ranks.findIndex((r) => r.name === f.currentRank.value);
    fill(f.desiredRank, g.ranks.slice(start + 1).map((r) => r.name), pre.desiredRank);
    pre = {};
    update();
  }

  // Display only. The server recomputes the real price from its own config.
  function update() {
    const g = games[f.game.value];
    const a = g.ranks.findIndex((r) => r.name === f.currentRank.value);
    const b = g.ranks.findIndex((r) => r.name === f.desiredRank.value);
    if (a < 0 || b <= a) { estimate.textContent = "—"; return; }

    let base = 0;
    for (let i = a; i < b; i++) base += g.ranks[i].cost;
    const extra = [...form.querySelectorAll('input[name="options"]:checked')]
      .reduce((sum, c) => sum + extras[c.value].mult, 0);
    estimate.textContent = money.format(base * modes[f.mode.value].mult * (1 + extra));
  }

  form.addEventListener("change", (e) => {
    if (e.target === f.game) onGame();
    else if (e.target === f.currentRank) onFrom();
    else update();
  });

  onGame();
})();