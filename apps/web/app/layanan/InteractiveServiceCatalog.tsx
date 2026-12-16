"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { benefits, consultationLink, filterBenefits, products, type Benefit, type BenefitFilter } from "@/lib/benefits";

function ProductArt({ curved }: { curved: boolean }) {
  return (
    <svg className="comparison-art" viewBox="0 0 400 116" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="116" fill={curved ? "#303b38" : "#e8e1d6"} />
      <g fill="none" stroke={curved ? "#cedbd1" : "#655848"} strokeWidth="1.2">
        {Array.from({ length: 26 }, (_, i) => curved ? (
          <ellipse key={i} cx={118 + i * 7} cy="58" rx="105" ry={22 + i * 2} transform="rotate(-24 200 58)" />
        ) : (
          <path key={i} d={`M${-105 + i * 11} 130 l150 -116 126 98 149 -116`} />
        ))}
      </g>
    </svg>
  );
}

export function InteractiveServiceCatalog({ topic }: { topic?: Benefit }) {
  const [filter, setFilter] = useState<BenefitFilter>("Semua");
  const [selected, setSelected] = useState<Benefit["id"][]>(topic ? [topic.id] : []);
  const rows = topic ? [topic] : filterBenefits(filter);
  const priorities = benefits.filter(b => selected.includes(b.id));

  return (
    <section className="comparison service-scroll-anchor" id="topik-manfaat" aria-labelledby="skema-solusi">
      <div className="comparison-controls">
        <h2 className="service-scroll-anchor" id="skema-solusi">{topic ? `Manfaat ${topic.kind.toLowerCase()}` : "Bandingkan manfaat"}</h2>
        {!topic && (
          <div role="group" aria-label="Filter jenis manfaat">
            {(["Semua", "Dasar", "Pilihan"] as const).map(kind => (
              <button key={kind} type="button" aria-pressed={filter === kind} onClick={() => setFilter(kind)}>{kind}</button>
            ))}
          </div>
        )}
      </div>
      <div className="comparison-grid service-scroll-anchor" id="pilihan-produk">
        <p>Manfaat dasar termasuk dalam program. Manfaat pilihan perlu ditambahkan sesuai ketentuan produk.</p>
        {products.map(product => (
          <div key={product.id}>
            <ProductArt curved={product.id === "pruworks"} />
            <h3>{product.name}</h3>
            <a href={product.riplay} target="_blank" rel="noopener noreferrer" aria-label={`RIPLAY ${product.name} (PDF, tab baru)`}>
              RIPLAY (PDF) <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          </div>
        ))}
      </div>
      {rows.map(benefit => (
        <div className="comparison-grid comparison-row" key={benefit.id}>
          <div>
            <label>
              <input type="checkbox" checked={selected.includes(benefit.id)} onChange={() => setSelected(current =>
                current.includes(benefit.id) ? current.filter(id => id !== benefit.id) : [...current, benefit.id]
              )} />
              {benefit.title}
            </label>
            {!topic && <Link href={`/layanan/manfaat/${benefit.slug}`} aria-label={`Detail ${benefit.title}`}>Detail <ArrowRight size={14} aria-hidden="true" /></Link>}
          </div>
          {products.map(product => (
            <div key={product.id}>
              <span className="comparison-product">{product.name}</span>
              <strong>Manfaat {benefit.kind.toLowerCase()}</strong>
              <p>{product.notes[benefit.id]}</p>
            </div>
          ))}
        </div>
      ))}
      <div className="comparison-summary">
        <p aria-live="polite"><strong>Prioritas konsultasi: </strong>{priorities.map(b => b.title).join(", ") || "Belum ada yang dipilih"}</p>
        <div className="service-page-actions">
          {products.map(product => (
            <Link className="service-page-button service-page-button-dark" key={product.id} href={consultationLink(product.id, selected)}>
              Bahas {product.name} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
      <p className="comparison-source">Sumber: RIPLAY Umum Prudential untuk kanal korporasi non-UOB, bagian Fitur Utama. Ketentuan kanal UOB dapat berbeda. Ringkasan ini bersifat informatif. Ketentuan polis yang mengikat.</p>
    </section>
  );
}
