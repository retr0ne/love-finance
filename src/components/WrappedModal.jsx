import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  FileDown,
  ImageDown,
  Loader2,
  X,
} from 'lucide-react';
import { shiftMonthPeriod } from '../hooks/useMonthlyReport';
import { getCurrentPeriod } from '../hooks/usePayments';
import { useWrappedData } from '../hooks/useWrappedData';
import { formatCurrency } from '../utils/formatters';
import {
  exportSingleSlideToPNG,
  exportWrappedToPDF,
} from '../utils/wrappedExporter';

const TOTAL_SLIDES = 7;

const GLASS_CARD_STYLE = {
  backgroundColor: 'rgba(255, 255, 255, 0.15)',
  border: '1px solid rgba(255, 255, 255, 0.30)',
  boxShadow:
    'inset 0 1px 0 rgba(255, 255, 255, 0.42), 0 14px 30px -10px rgba(0, 0, 0, 0.28)',
  backdropFilter: 'blur(16px)',
  WebkitBackdropFilter: 'blur(16px)',
  borderRadius: '22px',
};

const GLASS_DARK_PILL_STYLE = {
  backgroundColor: 'rgba(15, 18, 26, 0.28)',
  border: '1px solid rgba(255, 255, 255, 0.24)',
  boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.28)',
  borderRadius: '9999px',
};

function SlideProgressHeader({ activeIndex, onSelectSlide }) {
  return (
    <div className="relative z-20 px-4 pt-3.5">
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => {
          const isCompletedOrCurrent = idx <= activeIndex;
          return (
            <button
              key={idx}
              type="button"
              aria-label={`Ir a diapositiva ${idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectSlide?.(idx);
              }}
              className="h-1.5 overflow-hidden rounded-full transition-all"
              style={{
                backgroundColor: isCompletedOrCurrent
                  ? 'rgba(255, 255, 255, 0.95)'
                  : 'rgba(255, 255, 255, 0.28)',
                boxShadow:
                  idx === activeIndex
                    ? '0 0 8px rgba(255, 255, 255, 0.65)'
                    : 'none',
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

function SlideFooterBrand({ periodLabel, slideNumber }) {
  return (
    <div className="relative z-20 flex items-center justify-between px-5 pb-4 pt-2 text-[10px] font-semibold tracking-wide text-white/80">
      <span>🏡 Love &amp; Finance · {periodLabel}</span>
      <span className="tabular-nums">
        {slideNumber}/{TOTAL_SLIDES}
      </span>
    </div>
  );
}

/**
 * Renderiza cualquiera de las 7 diapositivas de tamaño exacto 360x640px.
 */
function WrappedSlideCanvas({ slideIndex, data, onSelectSlide }) {
  const {
    mode,
    periodLabel,
    totalSpent,
    paymentsSpent,
    purchasesSpent,
    totalIncome,
    netBalance,
    topContributor,
    topSpendingCategory,
    highestBillIncrease,
    mostProgressedCategory,
    leastProgressedCategory,
    totalItemsPurchased,
    homePersonality,
    homePersonalityEmoji,
    homePersonalityTagline,
  } = data;

  // 1. PORTADA ("Tu Hogar Wrapped")
  if (slideIndex === 0) {
    return (
      <div
        className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
        style={{
          background:
            'linear-gradient(155deg, #881337 0%, #DC2626 38%, #E07A5F 76%, #F4A261 100%)',
        }}
      >
        {/* Decoración SVG orgánica */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="315" cy="88" r="115" fill="rgba(254, 243, 199, 0.18)" />
          <circle cx="42" cy="210" r="85" fill="rgba(255, 255, 255, 0.10)" />
          <circle
            cx="180"
            cy="315"
            r="148"
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1.5"
            strokeDasharray="6 6"
          />
          <path
            d="M0,490 C90,450 165,535 260,495 C310,474 340,482 360,495 L360,640 L0,640 Z"
            fill="rgba(255, 255, 255, 0.11)"
          />
          <path
            d="M0,545 C105,515 215,585 360,535 L360,640 L0,640 Z"
            fill="rgba(17, 12, 16, 0.22)"
          />
        </svg>

        <SlideProgressHeader
          activeIndex={0}
          onSelectSlide={onSelectSlide}
        />

        <div className="relative z-10 flex flex-1 flex-col items-center justify-between px-6 py-5 text-center">
          {/* Medallón superior con logo + periodo */}
          <div className="flex flex-col items-center gap-2.5 pt-1">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-3xl p-1.5"
              style={GLASS_CARD_STYLE}
            >
              <img
                src="/favicon_finenpareja.png"
                alt="Logo Love & Finance"
                crossOrigin="anonymous"
                className="h-full w-full rounded-2xl object-cover"
              />
            </div>

            <span
              className="inline-flex items-center gap-1.5 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-amber-100"
              style={GLASS_DARK_PILL_STYLE}
            >
              ✨ {periodLabel} ✨
            </span>
          </div>

          {/* Título central */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-100/90">
              Tu Hogar Wrapped
            </p>
            <h2
              className="text-[32px] font-extrabold leading-[1.08] tracking-tight text-white"
              style={{ textShadow: '0 4px 18px rgba(0, 0, 0, 0.25)' }}
            >
              La historia de su hogar en números
            </h2>
            <p className="mx-auto max-w-[268px] text-xs leading-relaxed text-white/90">
              Todo lo que <strong>Dylan y Anny</strong> construyeron, cuidaron y
              lograron juntos durante este período 🏡💛
            </p>
          </div>

          {/* Tarjeta Liquid Glass de personalidad financiera */}
          <div className="w-full p-4 text-center" style={GLASS_CARD_STYLE}>
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-100">
              Personalidad de su hogar
            </span>
            <div className="mt-1.5 flex items-center justify-center gap-2">
              <span className="text-2xl">{homePersonalityEmoji}</span>
              <span className="text-lg font-extrabold tracking-tight text-white">
                {homePersonality}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-white/85">
              {homePersonalityTagline}
            </p>
          </div>
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={1} />
      </div>
    );
  }

  // 2. EL PULSO FINANCIERO
  if (slideIndex === 1) {
    const maxFlow = Math.max(totalIncome, totalSpent, 1);
    const incomeBarPct =
      totalIncome > 0 ? Math.max(8, Math.round((totalIncome / maxFlow) * 100)) : 0;
    const spentBarPct =
      totalSpent > 0 ? Math.max(8, Math.round((totalSpent / maxFlow) * 100)) : 0;
    const isPositive = netBalance >= 0;

    return (
      <div
        className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
        style={{
          background:
            'linear-gradient(160deg, #3B0712 0%, #7F1D1D 44%, #C2410C 85%, #F59E0B 100%)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="38" cy="110" r="105" fill="rgba(251, 191, 36, 0.14)" />
          <circle cx="330" cy="480" r="130" fill="rgba(255, 255, 255, 0.10)" />
          <path
            d="M-20,330 Q90,285 180,330 T380,320"
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="2"
          />
        </svg>

        <SlideProgressHeader
          activeIndex={1}
          onSelectSlide={onSelectSlide}
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between px-5 py-4">
          <div className="space-y-1 text-center">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-100"
              style={GLASS_DARK_PILL_STYLE}
            >
              💓 El Pulso Financiero
            </span>
            <h2 className="pt-1 text-2xl font-extrabold tracking-tight">
              Así se movió su caja
            </h2>
          </div>

          <div className="space-y-3">
            {/* Total Aportado */}
            <div className="p-4" style={GLASS_CARD_STYLE}>
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-200">
                <span>🌱 Total aportado</span>
                <span>100% hogar</span>
              </div>
              <p className="mt-1 truncate text-[28px] font-extrabold tracking-tight tabular-nums text-white">
                {formatCurrency(totalIncome)}
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  style={{
                    width: `${incomeBarPct}%`,
                    backgroundColor: '#34D399',
                  }}
                  className="h-full rounded-full"
                />
              </div>
            </div>

            {/* Total Gastado */}
            <div className="p-4" style={GLASS_CARD_STYLE}>
              <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
                <span>🛍️ Total invertido y pagado</span>
                <span>Pagos + Compras</span>
              </div>
              <p className="mt-1 truncate text-[28px] font-extrabold tracking-tight tabular-nums text-white">
                {formatCurrency(totalSpent)}
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  style={{
                    width: `${spentBarPct}%`,
                    backgroundColor: '#FBBF24',
                  }}
                  className="h-full rounded-full"
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-[11px] text-white/85 tabular-nums">
                <span>Pagos: {formatCurrency(paymentsSpent)}</span>
                <span>Compras: {formatCurrency(purchasesSpent)}</span>
              </div>
            </div>

            {/* Balance Neto del Período */}
            <div
              className="flex items-center justify-between px-4 py-3.5"
              style={{
                ...GLASS_CARD_STYLE,
                backgroundColor: isPositive
                  ? 'rgba(16, 185, 129, 0.24)'
                  : 'rgba(244, 63, 94, 0.26)',
              }}
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                  Balance del período
                </p>
                <p className="text-xs text-white/90">
                  {isPositive
                    ? '✨ Cerraron en positivo'
                    : '🔥 Mes de fuerte equipamiento'}
                </p>
              </div>
              <p className="text-lg font-extrabold tabular-nums text-white">
                {isPositive && netBalance > 0 ? '+' : ''}
                {formatCurrency(netBalance)}
              </p>
            </div>
          </div>
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={2} />
      </div>
    );
  }

  // 3. MVP DE LOS APORTES
  if (slideIndex === 2) {
    const isAnnyTop = topContributor.name === 'Anny';
    const isTie = topContributor.name === 'Empate';
    const bgGradient = isAnnyTop
      ? 'linear-gradient(155deg, #7C2D12 0%, #E07A5F 52%, #F59E0B 100%)'
      : isTie
      ? 'linear-gradient(155deg, #881337 0%, #BE123C 48%, #E07A5F 100%)'
      : 'linear-gradient(155deg, #650915 0%, #DC2626 52%, #EA580C 100%)';

    return (
      <div
        className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
        style={{ background: bgGradient }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="180" cy="195" r="115" fill="rgba(254, 243, 199, 0.16)" />
          <circle
            cx="180"
            cy="195"
            r="142"
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="1.5"
          />
          <path
            d="M0,530 C120,490 240,570 360,515 L360,640 L0,640 Z"
            fill="rgba(0, 0, 0, 0.18)"
          />
        </svg>

        <SlideProgressHeader
          activeIndex={2}
          onSelectSlide={onSelectSlide}
        />

        <div className="relative z-10 flex flex-1 flex-col items-center justify-between px-5 py-4 text-center">
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-100"
            style={GLASS_DARK_PILL_STYLE}
          >
            👑 MVP de los Aportes
          </span>

          {!topContributor.hasData ? (
            <div className="w-full space-y-3 p-6" style={GLASS_CARD_STYLE}>
              <div className="text-5xl">🤝</div>
              <h2 className="text-xl font-extrabold">
                Aún sin aportes en este período
              </h2>
              <p className="text-xs leading-relaxed text-white/85">
                Cuando Dylan o Anny registren ingresos en la caja común, aquí
                brillará el resumen del equipo.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center">
                <div
                  className="flex h-20 w-20 items-center justify-center rounded-full text-5xl"
                  style={GLASS_CARD_STYLE}
                >
                  👑
                </div>
                <h2
                  className="mt-3 text-3xl font-extrabold tracking-tight"
                  style={{ textShadow: '0 4px 16px rgba(0,0,0,0.22)' }}
                >
                  {isTie ? '¡Empate Perfecto!' : topContributor.name}
                </h2>
                <p className="mt-1 text-2xl font-black tabular-nums text-amber-200">
                  {formatCurrency(topContributor.amount)}
                </p>
                <span
                  className="mt-2 inline-block px-3 py-1 text-xs font-bold text-white"
                  style={GLASS_DARK_PILL_STYLE}
                >
                  {isTie
                    ? '50% cada uno · Sincronía total'
                    : `${topContributor.percent}% del total · +${formatCurrency(
                        topContributor.difference
                      )} de ventaja`}
                </span>
              </div>

              <div className="w-full space-y-3 p-4 text-left" style={GLASS_CARD_STYLE}>
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-black/25 p-0.5">
                  {topContributor.dylanPercent > 0 && (
                    <div
                      style={{
                        width: `${topContributor.dylanPercent}%`,
                        backgroundColor: '#FCA5A5',
                      }}
                      className="h-full rounded-l-full"
                    />
                  )}
                  {topContributor.annyPercent > 0 && (
                    <div
                      style={{
                        width: `${topContributor.annyPercent}%`,
                        backgroundColor: '#FDE68A',
                      }}
                      className="h-full rounded-r-full"
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
                  <div className="rounded-xl bg-black/20 p-2.5">
                    <p className="font-bold text-rose-200">
                      🔴 Dylan ({topContributor.dylanPercent}%)
                    </p>
                    <p className="mt-0.5 font-extrabold text-white">
                      {formatCurrency(topContributor.dylanAmount)}
                    </p>
                  </div>
                  <div className="rounded-xl bg-black/20 p-2.5">
                    <p className="font-bold text-amber-200">
                      🍑 Anny ({topContributor.annyPercent}%)
                    </p>
                    <p className="mt-0.5 font-extrabold text-white">
                      {formatCurrency(topContributor.annyAmount)}
                    </p>
                  </div>
                </div>

                <p className="text-center text-[11px] leading-snug text-white/90">
                  💛 Más allá de quién lideró la tabla, cada aporte construye el
                  hogar de los dos.
                </p>
              </div>
            </>
          )}
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={3} />
      </div>
    );
  }

  // 4. DONDE MÁS INVIRTIERON
  if (slideIndex === 3) {
    return (
      <div
        className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
        style={{
          background:
            'linear-gradient(160deg, #7C2D12 0%, #C2410C 45%, #E07A5F 80%, #FBBF24 100%)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path
            d="M275,70 C340,105 350,200 295,250 C240,300 140,285 110,220 C80,155 210,35 275,70 Z"
            fill="rgba(255, 255, 255, 0.12)"
          />
          <circle cx="55" cy="485" r="110" fill="rgba(254, 243, 199, 0.14)" />
        </svg>

        <SlideProgressHeader
          activeIndex={3}
          onSelectSlide={onSelectSlide}
        />

        <div className="relative z-10 flex flex-1 flex-col items-center justify-between px-5 py-4 text-center">
          <div className="space-y-1">
            <span
              className="inline-flex items-center gap-1.5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-100"
              style={GLASS_DARK_PILL_STYLE}
            >
              🎯 Donde más invirtieron
            </span>
            <h2 className="pt-1 text-2xl font-extrabold tracking-tight">
              Su categoría protagonista
            </h2>
          </div>

          <div className="flex flex-col items-center">
            <div
              className="flex h-28 w-28 items-center justify-center rounded-[34px] text-6xl"
              style={GLASS_CARD_STYLE}
            >
              {topSpendingCategory.emoji}
            </div>
            <h3
              className="mt-4 text-[28px] font-extrabold leading-tight tracking-tight"
              style={{ textShadow: '0 4px 16px rgba(0,0,0,0.22)' }}
            >
              {topSpendingCategory.name}
            </h3>
            {topSpendingCategory.hasData && (
              <span
                className="mt-2 px-3 py-1 text-[11px] font-bold text-amber-100"
                style={GLASS_DARK_PILL_STYLE}
              >
                {topSpendingCategory.kind === 'payment'
                  ? 'Pagos y servicios del hogar'
                  : 'Equipamiento y compras'}
              </span>
            )}
          </div>

          <div className="w-full space-y-2.5 p-4" style={GLASS_CARD_STYLE}>
            {topSpendingCategory.hasData ? (
              <>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-white/85">
                    Total destinado
                  </span>
                  <span className="text-2xl font-extrabold tabular-nums text-white">
                    {formatCurrency(topSpendingCategory.amount)}
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/25">
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(8, topSpendingCategory.percentOfSpent)
                      )}%`,
                      backgroundColor: '#FDE68A',
                    }}
                    className="h-full rounded-full"
                  />
                </div>
                <p className="text-xs font-medium text-white/90">
                  Representó el{' '}
                  <strong className="text-amber-200">
                    {topSpendingCategory.percentOfSpent}%
                  </strong>{' '}
                  de todo el gasto del período.
                </p>
              </>
            ) : (
              <p className="py-2 text-xs text-white/90">
                Aún no se registran compras ni pagos en este período.
              </p>
            )}
          </div>
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={4} />
      </div>
    );
  }

  // 5. LA ALERTA DEL MES / DEL AÑO (Factura con mayor alza)
  if (slideIndex === 4) {
    const hasSpike = highestBillIncrease.hasIncrease;
    const alertBg = hasSpike
      ? 'linear-gradient(160deg, #7F1D1D 0%, #B91C1C 45%, #EA580C 85%, #F59E0B 100%)'
      : 'linear-gradient(160deg, #064E3B 0%, #047857 48%, #0D9488 86%, #34D399 100%)';

    return (
      <div
        className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
        style={{ background: alertBg }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="295" cy="120" r="95" fill="rgba(255, 255, 255, 0.12)" />
          <path
            d="M0,470 Q95,430 180,470 T360,455 L360,640 L0,640 Z"
            fill="rgba(0, 0, 0, 0.16)"
          />
        </svg>

        <SlideProgressHeader
          activeIndex={4}
          onSelectSlide={onSelectSlide}
        />

        <div className="relative z-10 flex flex-1 flex-col items-center justify-between px-5 py-4 text-center">
          <span
            className="inline-flex items-center gap-1.5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white"
            style={GLASS_DARK_PILL_STYLE}
          >
            {mode === 'yearly' ? '⚡ La Alerta del Año' : '⚡ La Alerta del Mes'}
          </span>

          {hasSpike ? (
            <>
              <div className="flex flex-col items-center">
                <div
                  className="flex h-24 w-24 items-center justify-center rounded-3xl text-5xl"
                  style={GLASS_CARD_STYLE}
                >
                  {highestBillIncrease.emoji}
                </div>
                <span
                  className="mt-3 inline-flex items-center gap-1 rounded-full px-4 py-1 text-sm font-black tracking-tight text-amber-950"
                  style={{ backgroundColor: '#FDE047' }}
                >
                  📈 +{highestBillIncrease.increasePercent}%
                </span>
                <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight">
                  {highestBillIncrease.title}
                </h2>
                {highestBillIncrease.transitionLabel && (
                  <p className="mt-0.5 text-xs font-semibold uppercase tracking-wider text-amber-100/90">
                    {highestBillIncrease.category} ·{' '}
                    {highestBillIncrease.transitionLabel}
                  </p>
                )}
              </div>

              <div className="w-full space-y-3 p-4 text-left" style={GLASS_CARD_STYLE}>
                <div className="grid grid-cols-2 gap-2.5 tabular-nums">
                  <div className="rounded-2xl bg-black/20 p-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-white/75">
                      Mes anterior
                    </span>
                    <p className="mt-1 text-base font-bold text-white/90">
                      {formatCurrency(highestBillIncrease.previousAmount)}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/20 p-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                      Nuevo cobro
                    </span>
                    <p className="mt-1 text-base font-extrabold text-white">
                      {formatCurrency(highestBillIncrease.newAmount)}
                    </p>
                  </div>
                </div>
                <p className="text-center text-xs font-semibold text-amber-100 tabular-nums">
                  +{formatCurrency(highestBillIncrease.diffAmount)} adicionales
                  frente al mes previo 👀
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col items-center">
                <div
                  className="flex h-28 w-28 items-center justify-center rounded-full text-6xl"
                  style={GLASS_CARD_STYLE}
                >
                  🌿
                </div>
                <span
                  className="mt-4 inline-flex items-center gap-1 rounded-full px-4 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-950"
                  style={{ backgroundColor: '#A7F3D0' }}
                >
                  ✨ Ahorro ejemplar
                </span>
                <h2 className="mt-3 text-[26px] font-extrabold leading-tight tracking-tight">
                  ¡Cero sustos en facturas!
                </h2>
              </div>

              <div className="w-full p-4" style={GLASS_CARD_STYLE}>
                <p className="text-xs leading-relaxed text-white/95">
                  {highestBillIncrease.message}
                </p>
              </div>
            </>
          )}
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={5} />
      </div>
    );
  }

  // 6. AVANCE DEL HOGAR (Categoría mayor vs menor avance)
  if (slideIndex === 5) {
    return (
      <div
        className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
        style={{
          background:
            'linear-gradient(160deg, #4C1D95 0%, #9D174D 48%, #E07A5F 96%)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 640"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle cx="50" cy="135" r="95" fill="rgba(244, 114, 182, 0.16)" />
          <circle cx="315" cy="495" r="120" fill="rgba(251, 191, 36, 0.14)" />
        </svg>

        <SlideProgressHeader
          activeIndex={5}
          onSelectSlide={onSelectSlide}
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between px-5 py-4">
          <div className="space-y-1.5 text-center">
            <span
              className="inline-flex items-center gap-1.5 px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-amber-100"
              style={GLASS_DARK_PILL_STYLE}
            >
              🏡 Avance del Hogar
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight">
              Sus rincones en progreso
            </h2>
            <p className="text-xs font-medium text-white/85">
              <strong>{totalItemsPurchased}</strong>{' '}
              {totalItemsPurchased === 1
                ? 'objeto comprado'
                : 'objetos comprados'}{' '}
              en este período
            </p>
          </div>

          <div className="space-y-3.5">
            {/* Mayor avance */}
            <div className="space-y-2.5 p-4" style={GLASS_CARD_STYLE}>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-amber-300/25 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-200">
                  🏆 Rincón más equipado
                </span>
                <span className="text-xs font-extrabold tabular-nums text-amber-200">
                  {mostProgressedCategory.ratioLabel} (
                  {mostProgressedCategory.progressPercent}%)
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-3xl">{mostProgressedCategory.emoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-extrabold text-white">
                    {mostProgressedCategory.name}
                  </p>
                  <p className="text-[11px] text-white/80">
                    {mostProgressedCategory.hasData
                      ? '¡Liderando las metas cumplidas!'
                      : 'Agrega tus primeros deseos a la lista'}
                  </p>
                </div>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  style={{
                    width: `${Math.max(
                      mostProgressedCategory.hasData ? 6 : 0,
                      mostProgressedCategory.progressPercent
                    )}%`,
                    backgroundColor: '#34D399',
                  }}
                  className="h-full rounded-full"
                />
              </div>
            </div>

            {/* Menor avance / Próxima misión */}
            <div className="space-y-2.5 p-4" style={GLASS_CARD_STYLE}>
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-rose-100">
                  🌱 Próxima misión
                </span>
                <span className="text-xs font-extrabold tabular-nums text-white/90">
                  {leastProgressedCategory.ratioLabel} (
                  {leastProgressedCategory.progressPercent}%)
                </span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-3xl">
                  {leastProgressedCategory.emoji}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-base font-extrabold text-white">
                    {leastProgressedCategory.name}
                  </p>
                  <p className="text-[11px] text-white/80">
                    {leastProgressedCategory.hasData
                      ? '¡El siguiente espacio esperando cariño!'
                      : 'Sin pendientes registrados por ahora'}
                  </p>
                </div>
              </div>

              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/25">
                <div
                  style={{
                    width: `${Math.max(
                      leastProgressedCategory.progressPercent > 0 ? 6 : 0,
                      leastProgressedCategory.progressPercent
                    )}%`,
                    backgroundColor: '#FBBF24',
                  }}
                  className="h-full rounded-full"
                />
              </div>
            </div>
          </div>
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={6} />
      </div>
    );
  }

  // 7. POSTCARD COMPARTIBLE (Resumen Final)
  return (
    <div
      className="relative flex h-[640px] w-[360px] select-none flex-col justify-between overflow-hidden text-white"
      style={{
        background:
          'linear-gradient(150deg, #1E1118 0%, #7F1D1D 36%, #C2410C 72%, #E07A5F 100%)',
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 360 640"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <circle cx="315" cy="95" r="105" fill="rgba(251, 191, 36, 0.14)" />
        <circle cx="45" cy="540" r="120" fill="rgba(224, 122, 95, 0.22)" />
      </svg>

      <SlideProgressHeader
        activeIndex={6}
        onSelectSlide={onSelectSlide}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-between px-5 py-3.5">
        {/* Encabezado compacto de postal */}
        <div className="flex items-center gap-3">
          <img
            src="/favicon_finenpareja.png"
            alt="Logo"
            crossOrigin="anonymous"
            className="h-11 w-11 shrink-0 rounded-2xl border border-white/30 object-cover shadow-md"
          />
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-200">
              Resumen Oficial · {periodLabel}
            </p>
            <h2 className="truncate text-lg font-extrabold tracking-tight text-white">
              Dylan &amp; Anny Wrapped ✨
            </h2>
          </div>
        </div>

        {/* Grid Bento de Highlights */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5 tabular-nums">
            <div className="p-3" style={GLASS_CARD_STYLE}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-200">
                🌱 Aportado
              </span>
              <p className="mt-1 truncate text-sm font-extrabold text-white">
                {formatCurrency(totalIncome)}
              </p>
            </div>

            <div className="p-3" style={GLASS_CARD_STYLE}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                🛍️ Gastado
              </span>
              <p className="mt-1 truncate text-sm font-extrabold text-white">
                {formatCurrency(totalSpent)}
              </p>
            </div>

            <div className="p-3" style={GLASS_CARD_STYLE}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-200">
                👑 MVP Aportes
              </span>
              <p className="mt-1 truncate text-sm font-extrabold text-white">
                {topContributor.hasData
                  ? `${topContributor.name} (${topContributor.percent}%)`
                  : 'Sin aportes'}
              </p>
            </div>

            <div className="p-3" style={GLASS_CARD_STYLE}>
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                🎯 Top Gasto
              </span>
              <p className="mt-1 truncate text-sm font-extrabold text-white">
                {topSpendingCategory.emoji} {topSpendingCategory.name}
              </p>
            </div>
          </div>

          <div className="space-y-2 p-3.5" style={GLASS_CARD_STYLE}>
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-white/80">🏆 Mayor avance:</span>
              <strong className="truncate font-bold text-white">
                {mostProgressedCategory.emoji} {mostProgressedCategory.name} (
                {mostProgressedCategory.ratioLabel})
              </strong>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-white/80">⚡ Facturas:</span>
              <strong className="truncate font-bold text-amber-200">
                {highestBillIncrease.hasIncrease
                  ? `${highestBillIncrease.emoji} ${highestBillIncrease.title} (+${highestBillIncrease.increasePercent}%)`
                  : '🌿 Cero alzas'}
              </strong>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-white/80">📦 Compras logradas:</span>
              <strong className="font-bold text-white tabular-nums">
                {totalItemsPurchased}{' '}
                {totalItemsPurchased === 1 ? 'objeto' : 'objetos'}
              </strong>
            </div>
          </div>

          {/* Sello final de personalidad */}
          <div
            className="flex items-center justify-center gap-2 px-4 py-2.5 text-center"
            style={GLASS_DARK_PILL_STYLE}
          >
            <span className="text-base">{homePersonalityEmoji}</span>
            <span className="text-xs font-extrabold tracking-wide text-amber-100">
              {homePersonality}
            </span>
          </div>
        </div>

        <SlideFooterBrand periodLabel={periodLabel} slideNumber={7} />
      </div>
    </div>
  );
}

export default function WrappedModal({
  isOpen,
  onClose,
  initialMonth,
  items = [],
  categories = [],
  movements = [],
  paymentLogs = [],
  scheduledPayments = [],
  onNotify,
}) {
  const defaultMonth = initialMonth || getCurrentPeriod();
  const [mode, setMode] = useState('monthly');
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [selectedYear, setSelectedYear] = useState(() =>
    defaultMonth.slice(0, 4)
  );
  const [activeSlide, setActiveSlide] = useState(0);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingPng, setExportingPng] = useState(false);
  const [stageScale, setStageScale] = useState(1);

  const stageViewportRef = useRef(null);
  const slideRefs = useRef([]);
  const touchStartXRef = useRef(null);
  const touchStartYRef = useRef(null);

  // Sincroniza el mes inicial al abrir el modal
  useEffect(() => {
    if (isOpen && initialMonth) {
      setSelectedMonth(initialMonth);
      setSelectedYear(initialMonth.slice(0, 4));
      setActiveSlide(0);
    }
  }, [isOpen, initialMonth]);

  const activePeriodValue = mode === 'yearly' ? selectedYear : selectedMonth;

  const wrappedData = useWrappedData({
    mode,
    selectedPeriod: activePeriodValue,
    items,
    categories,
    movements,
    paymentLogs,
    scheduledPayments,
  });

  const goPrevSlide = useCallback(() => {
    setActiveSlide((prev) => Math.max(0, prev - 1));
  }, []);

  const goNextSlide = useCallback(() => {
    setActiveSlide((prev) => Math.min(TOTAL_SLIDES - 1, prev + 1));
  }, []);

  // Ajusta dinámicamente la escala 9:16 para que quepa completa en cualquier pantalla móvil
  useEffect(() => {
    if (!isOpen) return undefined;

    function updateScale() {
      const container = stageViewportRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const scaleW = (rect.width - 8) / 360;
      const scaleH = (rect.height - 8) / 640;
      const nextScale = Math.max(0.58, Math.min(1, scaleW, scaleH));
      setStageScale(nextScale);
    }

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [isOpen]);

  // Navegación con teclado (flechas izquierda/derecha y Escape)
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(e) {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (e.key === 'ArrowLeft') {
        goPrevSlide();
      } else if (e.key === 'ArrowRight') {
        goNextSlide();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, goPrevSlide, goNextSlide]);

  if (!isOpen) return null;

  function handleModeSwitch(nextMode) {
    if (nextMode === mode) return;
    if (nextMode === 'yearly') {
      setSelectedYear(selectedMonth.slice(0, 4));
    }
    setMode(nextMode);
    setActiveSlide(0);
  }

  function handleShiftPeriod(delta) {
    if (mode === 'yearly') {
      setSelectedYear((prev) => String(Number(prev) + delta));
    } else {
      const nextM = shiftMonthPeriod(selectedMonth, delta);
      setSelectedMonth(nextM);
      setSelectedYear(nextM.slice(0, 4));
    }
    setActiveSlide(0);
  }

  function handleTouchStart(e) {
    const touch = e.touches?.[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  }

  function handleTouchEnd(e) {
    const touch = e.changedTouches?.[0];
    if (!touch || touchStartXRef.current === null) return;
    const dx = touch.clientX - touchStartXRef.current;
    const dy = Math.abs(touch.clientY - (touchStartYRef.current || 0));
    touchStartXRef.current = null;
    touchStartYRef.current = null;

    if (Math.abs(dx) > 42 && Math.abs(dx) > dy) {
      if (dx < 0) goNextSlide();
      else goPrevSlide();
    }
  }

  function handleStageClick(e) {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.32) {
      goPrevSlide();
    } else if (relX > 0.68) {
      goNextSlide();
    }
  }

  async function handleExportPdf() {
    if (exportingPdf || exportingPng) return;
    setExportingPdf(true);
    try {
      const filename = `Hogar_Wrapped_${wrappedData.periodKey}.pdf`;
      await exportWrappedToPDF(slideRefs.current, filename);
      onNotify?.(`Wrapped PDF descargado (${wrappedData.periodLabel})`);
    } catch {
      onNotify?.('No se pudo generar el PDF Wrapped', 'info');
    } finally {
      setExportingPdf(false);
    }
  }

  async function handleExportPng() {
    if (exportingPng || exportingPdf) return;
    setExportingPng(true);
    try {
      const targetNode = slideRefs.current[activeSlide];
      const filename = `Hogar_Wrapped_${wrappedData.periodKey}_Slide_${
        activeSlide + 1
      }.png`;
      await exportSingleSlideToPNG(targetNode, filename);
      onNotify?.(`Tarjeta #${activeSlide + 1} guardada en PNG`);
    } catch {
      onNotify?.('No se pudo guardar la tarjeta PNG', 'info');
    } finally {
      setExportingPng(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hogar Wrapped"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-black/85 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pt-[max(0.75rem,env(safe-area-inset-top,0px))] text-white backdrop-blur-xl"
    >
      {/* Barra superior: Selector Mensual/Anual + Selector de período + Cerrar */}
      <div className="mx-auto flex w-full max-w-xl flex-wrap items-center justify-between gap-2">
        {/* Switch Mensual / Anual */}
        <div className="inline-flex items-center rounded-full border border-white/20 bg-white/10 p-0.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleModeSwitch('monthly')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              mode === 'monthly'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Mensual
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('yearly')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              mode === 'yearly'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-white/80 hover:text-white'
            }`}
          >
            Anual
          </button>
        </div>

        {/* Selector de mes o año */}
        <div className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-white/10 px-1.5 py-0.5 backdrop-blur-md">
          <button
            type="button"
            onClick={() => handleShiftPeriod(-1)}
            aria-label="Período anterior"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <span className="min-w-[104px] px-1 text-center text-xs font-bold text-white">
            {wrappedData.periodLabel}
          </span>
          <button
            type="button"
            onClick={() => handleShiftPeriod(1)}
            aria-label="Período siguiente"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full text-white/80 transition hover:bg-white/15 hover:text-white"
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>

        {/* Botón cerrar */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar Wrapped"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/90 transition hover:bg-white/20"
        >
          <X className="h-4 w-4" strokeWidth={2.1} />
        </button>
      </div>

      {/* Área central 9:16 estilo Stories con flechas laterales en escritorio */}
      <div
        ref={stageViewportRef}
        className="relative my-2 flex min-h-0 flex-1 items-center justify-center"
      >
        {/* Flecha izquierda (escritorio) */}
        <button
          type="button"
          onClick={goPrevSlide}
          disabled={activeSlide === 0}
          aria-label="Diapositiva anterior"
          className="mr-4 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 disabled:pointer-events-none disabled:opacity-25 sm:inline-flex"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={2.2} />
        </button>

        {/* Contenedor escalado proporcionalmente para pantallas pequeñas */}
        <div
          style={{
            width: `${Math.round(360 * stageScale)}px`,
            height: `${Math.round(640 * stageScale)}px`,
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          onClick={handleStageClick}
          className="relative shrink-0 cursor-pointer overflow-hidden rounded-[28px] shadow-[0_24px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/25"
        >
          <div
            style={{
              width: '360px',
              height: '640px',
              transform: `scale(${stageScale})`,
              transformOrigin: 'top left',
            }}
          >
            <WrappedSlideCanvas
              slideIndex={activeSlide}
              data={wrappedData}
              onSelectSlide={setActiveSlide}
            />
          </div>
        </div>

        {/* Flecha derecha (escritorio) */}
        <button
          type="button"
          onClick={goNextSlide}
          disabled={activeSlide === TOTAL_SLIDES - 1}
          aria-label="Siguiente diapositiva"
          className="ml-4 hidden h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20 disabled:pointer-events-none disabled:opacity-25 sm:inline-flex"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={2.2} />
        </button>
      </div>

      {/* Acciones inferiores de exportación (.liquid-glass-pill) */}
      <div className="mx-auto flex w-full max-w-md flex-col gap-2 sm:flex-row sm:justify-center">
        <button
          type="button"
          disabled={exportingPdf || exportingPng}
          onClick={handleExportPdf}
          className="liquid-glass-pill inline-flex flex-1 items-center justify-center gap-2 border-white/30 bg-white/15 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/25 disabled:opacity-60"
        >
          {exportingPdf ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-200" />
              <span>Generando tu Wrapped PDF...</span>
            </>
          ) : (
            <>
              <FileDown className="h-4 w-4 shrink-0 text-amber-200" strokeWidth={2} />
              <span>Descargar PDF completo</span>
            </>
          )}
        </button>

        <button
          type="button"
          disabled={exportingPng || exportingPdf}
          onClick={handleExportPng}
          className="liquid-glass-pill inline-flex flex-1 items-center justify-center gap-2 border-white/25 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 disabled:opacity-60"
        >
          {exportingPng ? (
            <>
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
              <span>Guardando PNG...</span>
            </>
          ) : (
            <>
              <ImageDown className="h-4 w-4 shrink-0 text-rose-200" strokeWidth={2} />
              <span>Guardar esta tarjeta (PNG)</span>
            </>
          )}
        </button>
      </div>

      {/* Escenario oculto fuera de pantalla con las 7 diapositivas a 360x640 sin escala ni recortes */}
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          left: '-9999px',
          top: '0px',
          width: '360px',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        {Array.from({ length: TOTAL_SLIDES }).map((_, idx) => (
          <div
            key={idx}
            ref={(el) => {
              slideRefs.current[idx] = el;
            }}
            style={{ width: '360px', height: '640px', overflow: 'hidden' }}
          >
            <WrappedSlideCanvas slideIndex={idx} data={wrappedData} />
          </div>
        ))}
      </div>
    </div>
  );
}
