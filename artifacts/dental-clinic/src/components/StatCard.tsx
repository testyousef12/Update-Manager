interface StatCardProps {
  label: string;
  value: string | number;
  icon?: string;
  color?: string;
  sub?: string;
}

export default function StatCard({ label, value, icon, color = "blue", sub }: StatCardProps) {
  const colors: Record<string, string> = {
    blue: "from-blue-600/30 to-blue-800/30 border-blue-500/30",
    green: "from-green-600/30 to-green-800/30 border-green-500/30",
    amber: "from-amber-600/30 to-amber-800/30 border-amber-500/30",
    red: "from-red-600/30 to-red-800/30 border-red-500/30",
    purple: "from-purple-600/30 to-purple-800/30 border-purple-500/30",
    cyan: "from-cyan-600/30 to-cyan-800/30 border-cyan-500/30",
  };

  return (
    <div className={`bg-gradient-to-br ${colors[color] || colors.blue} border rounded-xl p-4 backdrop-blur-sm`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-white/60 text-xs mb-1">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {sub && <p className="text-xs text-white/50 mt-1">{sub}</p>}
        </div>
        {icon && <span className="text-2xl opacity-80">{icon}</span>}
      </div>
    </div>
  );
}
