import { useRef, useEffect } from 'react';

export default function EquityChart({ data, width = 800, height = 300, showDrawdown = false }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data || data.length < 2) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const padding = { top: 20, right: 20, bottom: 40, left: 60 };
    const chartW = width - padding.left - padding.right;
    const chartH = height - padding.top - padding.bottom;

    const values = data.map(d => showDrawdown ? d.drawdownPercent : d.equity);
    const minVal = Math.min(...values);
    const maxVal = Math.max(...values);
    const range = maxVal - minVal || 1;

    const getX = (i) => padding.left + (i / (data.length - 1)) * chartW;
    const getY = (v) => padding.top + chartH - ((v - minVal) / range) * chartH;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = '#262D3D';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      const val = maxVal - (range / 4) * i;
      ctx.fillStyle = '#94A3B8';
      ctx.font = '10px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(showDrawdown ? `${val.toFixed(1)}%` : `$${val.toLocaleString()}`, padding.left - 8, y + 3);
    }

    // Line
    ctx.beginPath();
    ctx.strokeStyle = showDrawdown ? '#EF4444' : '#D4AF37';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    data.forEach((d, i) => {
      const x = getX(i);
      const y = getY(showDrawdown ? d.drawdownPercent : d.equity);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Area fill
    ctx.beginPath();
    ctx.moveTo(getX(0), getY(showDrawdown ? data[0].drawdownPercent : data[0].equity));
    data.forEach((d, i) => {
      ctx.lineTo(getX(i), getY(showDrawdown ? d.drawdownPercent : d.equity));
    });
    ctx.lineTo(getX(data.length - 1), padding.top + chartH);
    ctx.lineTo(getX(0), padding.top + chartH);
    ctx.closePath();
    const gradient = ctx.createLinearGradient(0, padding.top, 0, padding.top + chartH);
    gradient.addColorStop(0, showDrawdown ? 'rgba(239,68,68,0.15)' : 'rgba(212,175,55,0.15)');
    gradient.addColorStop(1, 'rgba(11,15,23,0)');
    ctx.fillStyle = gradient;
    ctx.fill();

    // X labels (first, middle, last)
    ctx.fillStyle = '#94A3B8';
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    const labelIndices = [0, Math.floor(data.length / 2), data.length - 1];
    labelIndices.forEach(i => {
      const d = data[i];
      const date = new Date(d.date);
      const label = `${date.getMonth() + 1}/${date.getDate()}`;
      ctx.fillText(label, getX(i), height - 10);
    });

  }, [data, width, height, showDrawdown]);

  if (!data || data.length < 2) {
    return (
      <div className="w-full h-[300px] bg-khoiban-surface rounded-xl border border-khoiban-border flex items-center justify-center">
        <p className="text-khoiban-muted text-sm">Not enough data to display chart</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <canvas ref={canvasRef} className="rounded-xl" />
    </div>
  );
}
