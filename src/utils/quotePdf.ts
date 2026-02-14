import { QUOTE_STATUS } from "@/constants/quoteStatus";
import { fetchCompany } from "@/services/companies";
import { fetchContact } from "@/services/contacts";
import { fetchQuoteItems } from "@/services/quotes";
import { fetchUsers } from "@/services/users";
import type { Quote } from "@/types/database";
import { formatDateDisplay } from "@/utils/dateHelpers";

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export async function exportQuoteToPdf({
  quote,
  exportedByName,
  t,
}: {
  quote: Quote;
  exportedByName: string;
  t: (key: string) => string;
}): Promise<void> {
  const [quoteItems, users, company, contact] = await Promise.all([
    fetchQuoteItems(quote.id),
    fetchUsers(),
    quote.company_id ? fetchCompany(quote.company_id) : Promise.resolve(null),
    quote.contact_id ? fetchContact(quote.contact_id) : Promise.resolve(null),
  ]);

  const printWindow = window.open("", "_blank", "width=1100,height=900");
  if (!printWindow) return;

  const createdByName =
    users.find((u) => u.id === quote.created_by)?.full_name ??
    quote.created_by ??
    "—";
  const safeExportedByName = exportedByName.trim() || "—";
  const isApprovedQuote = quote.status === QUOTE_STATUS.APPROVED;
  const quoteTitle = quote.name?.trim() ? quote.name : `Quote ${quote.id.slice(0, 8)}`;

  const itemRows =
    quoteItems.length > 0
      ? quoteItems
          .map(
            (item) => `
      <tr>
        <td>${escapeHtml(item.description ?? "—")}</td>
        <td>${item.quantity}</td>
        <td>${item.unit_price.toLocaleString()}</td>
        <td>${item.discount_percent}%</td>
        <td>${item.line_total.toLocaleString()}</td>
      </tr>
    `
          )
          .join("")
      : `
      <tr>
        <td colspan="5" style="text-align:center;color:#6b7280;">No items</td>
      </tr>
    `;

  const watermarkTiles = Array.from({ length: 24 }, () => {
    return `<span>${escapeHtml(safeExportedByName)}</span>`;
  }).join("");

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(quoteTitle)}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            margin: 0;
            background: #e5e7eb;
            color: #111827;
            font-family: Inter, Arial, Helvetica, sans-serif;
          }
          .watermark-layer {
            position: fixed;
            inset: 0;
            pointer-events: none;
            z-index: 10;
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            align-content: space-around;
            justify-items: center;
            gap: 38px 12px;
            transform: rotate(-30deg);
            transform-origin: center;
          }
          .watermark-layer span {
            font-size: 30px;
            font-weight: 700;
            letter-spacing: 0.5px;
            color: rgba(220, 38, 38, 0.14);
            text-transform: uppercase;
            white-space: nowrap;
          }
          .page-wrap {
            min-height: 100vh;
            display: flex;
            justify-content: center;
            padding: 24px;
            position: relative;
            z-index: 1;
          }
          .page {
            width: 794px;
            min-height: 1123px;
            background: #fff;
            border-radius: 8px;
            padding: 28px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.08);
          }
          .top {
            display: flex;
            align-items: start;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 16px;
          }
          .small {
            color: #4b5563;
            font-size: 12px;
            line-height: 1.5;
          }
          .title {
            font-weight: 700;
            margin-bottom: 8px;
            font-size: 16px;
          }
          .card {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 12px;
            margin-bottom: 16px;
          }
          .section-title {
            font-size: 14px;
            font-weight: 700;
            margin: 16px 0 8px;
          }
          .details-grid {
            border-top: 1px solid #f3f4f6;
            border-bottom: 1px solid #f3f4f6;
            margin-bottom: 12px;
          }
          .detail-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            padding: 6px 0;
            border-bottom: 1px solid #f3f4f6;
            font-size: 12px;
          }
          .detail-row:last-child {
            border-bottom: 0;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 12px;
          }
          th {
            text-align: left;
            color: #4b5563;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
          }
          td {
            padding: 7px 0;
            border-bottom: 1px solid #f3f4f6;
            vertical-align: top;
          }
          .total-row td {
            border-bottom: 0;
            font-weight: 700;
          }
          .meta {
            margin-top: 24px;
            padding-top: 12px;
            border-top: 1px dashed #d1d5db;
            display: flex;
            justify-content: space-between;
            gap: 12px;
            color: #4b5563;
            font-size: 12px;
          }
          @media print {
            body {
              background: #fff;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .page-wrap {
              padding: 0;
            }
            .page {
              width: 100%;
              min-height: auto;
              border-radius: 0;
              box-shadow: none;
              padding: 16mm;
            }
          }
        </style>
      </head>
      <body>
        ${!isApprovedQuote ? `<div class="watermark-layer">${watermarkTiles}</div>` : ""}
        <div class="page-wrap">
          <div class="page">
            <div class="top">
              <div>
                <div class="title">${escapeHtml(quoteTitle)}</div>
                <div class="small">${escapeHtml(quote.id)}</div>
              </div>
              <div class="small" style="text-align:right;">
                <div>Date: ${escapeHtml(formatDateDisplay(quote.quote_date))}</div>
                <div>Status: ${escapeHtml(t(`quotes.status.${quote.status}`))}</div>
                <div>Currency: ${escapeHtml(quote.currency)}</div>
              </div>
            </div>

            <div class="card">
              <div class="small" style="font-weight:700;margin-bottom:6px;">BILL TO</div>
              <div class="small">${escapeHtml(contact?.first_name ?? company?.name ?? quote.company_id)}</div>
              ${contact?.email ? `<div class="small">${escapeHtml(contact.email)}</div>` : ""}
              ${
                contact?.mobile || contact?.phone
                  ? `<div class="small">${escapeHtml(contact.mobile ?? contact.phone ?? "")}</div>`
                  : ""
              }
            </div>

            <div class="section-title">Quote Details</div>
            <div class="details-grid">
              <div class="detail-row"><span class="small">QUOTE DATE</span><span class="small">${escapeHtml(
                formatDateDisplay(quote.quote_date)
              )}</span></div>
              <div class="detail-row"><span class="small">EXPIRY DATE</span><span class="small">${escapeHtml(
                quote.expiry_date ? formatDateDisplay(quote.expiry_date) : "—"
              )}</span></div>
              <div class="detail-row"><span class="small">STATUS</span><span class="small">${escapeHtml(
                t(`quotes.status.${quote.status}`)
              )}</span></div>
            </div>

            <div class="section-title">Items</div>
            <table>
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Qty</th>
                  <th>Unit Price</th>
                  <th>Discount</th>
                  <th>Line Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemRows}
                <tr class="total-row">
                  <td colspan="4">Total</td>
                  <td>${quote.total_amount.toLocaleString()} ${escapeHtml(quote.currency)}</td>
                </tr>
              </tbody>
            </table>

            <div class="meta">
              <div>${escapeHtml(t("quotes.pdfCreatedBy"))}: ${escapeHtml(createdByName)}</div>
              <div>${escapeHtml(t("quotes.pdfExportedBy"))}: ${escapeHtml(safeExportedByName)}</div>
            </div>
          </div>
        </div>
        <script>
          window.onload = () => {
            setTimeout(() => {
              window.focus();
              window.print();
            }, 250);
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
