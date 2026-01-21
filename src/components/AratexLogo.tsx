import Image from "next/image";

export function AratexLogo() {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
        <span className="text-white font-bold text-sm">A</span>
      </div>
      <span className="font-bold text-xl text-gray-900">Aratex</span>
    </div>
  );
}
