"use client";

import React, { useState, useEffect } from "react";
import { AdminTitle, FilterTabs, StatusChip, Loading, EmptyState } from "@/components/admin/ui";
import { formatINR, formatDate } from "@/lib/utils";
import { Download, Printer } from "lucide-react";

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState("sales");
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReport = () => {
    setLoading(true);
    fetch(`/api/admin/reports?type=${reportType}`)
      .then((res) => res.json())
      .then((d) => setReportData(d.data || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadReport();
  }, [reportType]);

  const exportCSV = () => {
    if (reportData.length === 0) return;
    const headers = Object.keys(reportData[0]).filter(
      (k) => typeof reportData[0][k] !== "object"
    );
    const rows = reportData.map((row) =>
      headers.map((h) => JSON.stringify(row[h] ?? "")).join(",")
    );
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `mustafa_mobile_${reportType}_report.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      <AdminTitle title="Reports" sub="Financial summaries, repair statistics and inventory movements.">
        <button type="button" onClick={exportCSV} className="adm-btn adm-btn-primary">
          <Download className="h-4 w-4" />
          Export CSV
        </button>
        <button type="button" onClick={() => window.print()} className="adm-btn adm-btn-secondary">
          <Printer className="h-4 w-4" />
          Print report
        </button>
      </AdminTitle>

      <FilterTabs
        value={reportType}
        onChange={setReportType}
        tabs={[
          { id: "sales", label: "Product sales & orders" },
          { id: "repairs", label: "Repairs & service revenue" },
          { id: "inventory", label: "Inventory levels" },
          { id: "customers", label: "Customer activity" },
        ]}
      />

      {loading ? (
        <Loading text="Generating report data..." />
      ) : reportData.length === 0 ? (
        <EmptyState title="No report entries found" />
      ) : (
        <table className="adm-table">
          <thead>
            <tr>
              <th>Reference / item</th>
              <th>Primary information</th>
              <th>Amount / units</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {reportData.map((row: any) => (
              <tr key={row.id}>
                <td className="tabular font-bold text-navy-900">{row.orderNumber || row.bookingNumber || row.name}</td>
                <td data-label="Info">{row.customer?.name || row.brand || row.category?.name || row.phone || "-"}</td>
                <td data-label="Amount / units" className="tabular font-bold text-navy-900">
                  {row.totalAmount !== undefined
                    ? formatINR(row.totalAmount)
                    : row.sellingPrice !== undefined
                    ? formatINR(row.sellingPrice)
                    : row.stock !== undefined
                    ? `${row.stock} in stock`
                    : "-"}
                </td>
                <td data-label="Status"><StatusChip status={row.status || (row.isActive ? "ACTIVE" : "INACTIVE")} /></td>
                <td data-label="Date">{formatDate(row.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
