"use client";

import React, { useState, useEffect } from "react";
import { formatINR, formatDate } from "@/lib/utils";
import { BarChart3, Download, Printer, Filter, Loader2, FileSpreadsheet } from "lucide-react";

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Business Reports & Analytics</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Export financial summaries, repair turnaround statistics, and inventory movements.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={exportCSV}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-xs transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200 pb-3 overflow-x-auto">
        {[
          { id: "sales", label: "Product Sales & Orders" },
          { id: "repairs", label: "Repairs & Service Revenue" },
          { id: "inventory", label: "Inventory Levels" },
          { id: "customers", label: "Customer Activity" },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setReportType(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-xs whitespace-nowrap ${
              reportType === tab.id
                ? "bg-[#155EEF] text-white"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-[#155EEF]" />
            <p className="text-xs mt-2">Generating report data...</p>
          </div>
        ) : reportData.length === 0 ? (
          <div className="py-16 text-center text-slate-400 space-y-2">
            <FileSpreadsheet className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-bold text-slate-700 text-sm">No report entries found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] tracking-wider border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-4">Reference / Item</th>
                  <th className="p-4">Primary Information</th>
                  <th className="p-4">Amount / Units</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportData.map((row: any) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-4 font-mono font-bold text-slate-900">
                      {row.orderNumber || row.bookingNumber || row.name}
                    </td>
                    <td className="p-4 font-medium text-slate-700">
                      {row.customer?.name || row.brand || row.category?.name || row.phone || "-"}
                    </td>
                    <td className="p-4 font-black text-slate-900 text-sm">
                      {row.totalAmount !== undefined
                        ? formatINR(row.totalAmount)
                        : row.sellingPrice !== undefined
                        ? formatINR(row.sellingPrice)
                        : row.stock !== undefined
                        ? `${row.stock} in stock`
                        : "-"}
                    </td>
                    <td className="p-4">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] border border-slate-200">
                        {row.status || (row.isActive ? "ACTIVE" : "INACTIVE")}
                      </span>
                    </td>
                    <td className="p-4 text-[11px] text-slate-500">
                      {formatDate(row.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
