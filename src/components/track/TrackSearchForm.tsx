import { Loader2, Search } from "lucide-react";

interface TrackSearchFormProps {
  refNumber: string;
  setRefNumber: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  loading: boolean;
  error: string | null;
  handleTrack: () => void;
}

export function TrackSearchForm({
  refNumber,
  setRefNumber,
  phone,
  setPhone,
  loading,
  error,
  handleTrack,
}: TrackSearchFormProps) {
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleTrack();
        }}
        className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div>
          <label htmlFor="track-ref" className="field-label">Booking or order number *</label>
          <input
            id="track-ref"
            type="text"
            required
            autoCapitalize="characters"
            placeholder="e.g. MM-SRV-2026-00001"
            value={refNumber}
            onChange={(e) => setRefNumber(e.target.value.toUpperCase())}
            className="field tabular"
          />
        </div>

        <div>
          <label htmlFor="track-phone" className="field-label">Mobile number *</label>
          <input
            id="track-phone"
            type="tel"
            inputMode="numeric"
            required
            maxLength={10}
            placeholder="10 digits"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="field tabular"
          />
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          {loading ? "Searching..." : "Track status"}
        </button>
      </form>

      {error && (
        <p role="alert" className="rise mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
