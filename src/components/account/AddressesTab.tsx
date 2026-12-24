import type { AccountAddress } from "./types";

interface AddressesTabProps {
  addresses: AccountAddress[];
}

export function AddressesTab({
  addresses,
}: AddressesTabProps) {
  return (
    <div>
      <h2 className="section-title">Saved addresses</h2>
      <p className="mt-1 text-slate-600">
        Addresses are automatically verified against Mustafa Mobile&apos;s 20 KM doorstep coverage area.
      </p>

      {addresses.length === 0 ? (
        <div className="empty-state mt-6">
          <p className="text-navy-700">
            No saved addresses yet. Addresses you use during service booking or checkout will be saved here automatically.
          </p>
        </div>
      ) : (
        <ul className="ruled mt-6 divide-y divide-slate-200">
          {addresses.map((addr, i) => (
            <li key={addr.id} className="rise py-4" style={{ "--i": i } as React.CSSProperties}>
              <p className="font-semibold text-navy-900">
                {addr.label || "Home address"}
                {addr.isDefault && <span className="ml-2 text-sm text-primary-700">Default</span>}
              </p>
              <p className="text-navy-700 break-words">
                {addr.doorNo}, {addr.street ? `${addr.street}, ` : ""}{addr.area}, {addr.city} - {addr.pincode}
              </p>
              {addr.landmark && <p className="text-sm text-slate-600">Landmark: {addr.landmark}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
