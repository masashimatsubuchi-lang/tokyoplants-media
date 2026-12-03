import { BaseProduct } from "@/lib/posts";

export default function BaseProductBlock({ products }: { products: BaseProduct[] }) {
  if (products.length === 0) return null;

  const isSoilProduct = (product: BaseProduct): boolean => {
    const soilKeywords = ["I'm original SOIL", "観葉植物の土"];
    return soilKeywords.some((keyword) => product.title.includes(keyword)) || product.url.includes("/items/99620939");
  };

  const isTowelProduct = (product: BaseProduct): boolean => {
    return product.title.includes("Botanical Towel") || product.url.includes("/items/135803882");
  };

  const isSocksProduct = (product: BaseProduct): boolean => {
    return product.title.includes("Botanical Socks") || product.url.includes("/items/164953353");
  };

  const isMochiPot = (product: BaseProduct): boolean => {
    return product.title.includes("MOCHI POT") || product.url.includes("/items/140571906");
  };

  // Hachiman-kasei Sen（S・M・チアーズスタンド・専用ロープ）。仕入れ品
  const SEN_IMAGES: Record<string, string> = {
    "166998845": "/images/products/sen/pot-s-bk.jpg",
    "166998875": "/images/products/sen/pot-m-gy.jpg",
    "167062417": "/images/products/sen/stand-s-bk.jpg",
    "167089954": "/images/products/sen/rope-hang.jpg",
    // ギフトセット（2点・3点）。campaign は gift-set
    "167758568": "/images/products/gift/set2.jpg",
    "167755630": "/images/products/gift/set3.jpg",
  };
  const senId = (product: BaseProduct): string | undefined =>
    Object.keys(SEN_IMAGES).find((id) => product.url.includes(`/items/${id}`));

  const isHydroProduct = (product: BaseProduct): boolean => {
    return product.title.includes("HYDRO MINERAL") || product.url.includes("/items/142692278");
  };

  const isWarocqueanum = (product: BaseProduct): boolean => {
    return product.title.includes("Warocqueanum") || product.title.includes("ワロクアーナム") || product.url.includes("/items/94920117");
  };

  const isRegale = (product: BaseProduct): boolean => {
    return product.title.includes("Regale") || product.title.includes("レガレ") || product.url.includes("/items/94918874");
  };

  const isHolyGrail = (product: BaseProduct): boolean => {
    return product.title.includes("Holy Grail") || product.title.includes("ホーリーグレイル") || product.url.includes("/items/144787813");
  };

  const isLeatherBotanical = (product: BaseProduct): boolean => {
    return product.title.includes("Leather Botanical") || product.url.includes("/categories/7318231") || product.url.includes("/items/143263775");
  };

  const addUtm = (url: string, campaign: string): string => {
    const u = new URL(url);
    u.searchParams.set("utm_source", "media");
    u.searchParams.set("utm_medium", "article");
    u.searchParams.set("utm_campaign", campaign);
    u.searchParams.set("utm_content", "bottom");
    return u.toString();
  };

  const getProductUrl = (product: BaseProduct): string => {
    if (isSoilProduct(product)) return addUtm(product.url, "original-soil");
    if (isHydroProduct(product)) return addUtm(product.url, "hydro-mineral");
    if (isTowelProduct(product)) return addUtm(product.url, "botanical-towel");
    if (isSocksProduct(product)) return addUtm(product.url, "botanical-socks");
    if (isMochiPot(product)) return addUtm(product.url, "mochi-pot");
    const id = senId(product);
    if (id === "167758568" || id === "167755630") return addUtm(product.url, "gift-set");
    if (id) return addUtm(product.url, "sen");
    return addUtm(product.url, "other");
  };

  const getProductImage = (product: BaseProduct): string | undefined => {
    if (product.image) return product.image;

    if (isSoilProduct(product)) return "/images/products/im-original-soil-main.jpg";
    if (isTowelProduct(product)) return "/images/products/botanical-towel-door.jpg";
    if (isSocksProduct(product)) return "/images/products/botanical-socks-main.jpg";
    if (isHydroProduct(product)) return "/images/products/hydro-mineral-main.jpg";
    if (isMochiPot(product)) return "/images/products/mochi-pot-main.jpg";
    const sen = senId(product);
    if (sen) return SEN_IMAGES[sen];
    if (isWarocqueanum(product)) return "/images/products/anthurium-warocqueanum-group.jpg";
    if (isRegale(product)) return "/images/products/anthurium-regale-group.jpg";
    if (isHolyGrail(product)) return "/images/products/alocasia-holy-grail-group.jpg";
    if (isLeatherBotanical(product)) return "/images/products/leather-botanical-monstera-pot.jpg";
    return undefined;
  };

  return (
    <section className="mt-12 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/40 p-6 md:p-7">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-extrabold tracking-tight text-gray-900">
          tokyoplants で購入する
        </h2>
        <a
          href="https://www.tokyoplants.com?utm_source=media&utm_medium=article&utm_campaign=base-product-block&utm_content=bottom"
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-emerald-700 hover:text-emerald-900 transition-colors"
        >
          ショップを見る →
        </a>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {products.map((product) => {
          const isSoldOut = product.price === "SOLD OUT";
          const productImage = getProductImage(product);
          const isSoil = isSoilProduct(product);
          const isTowel = isTowelProduct(product);
          const isSocks = isSocksProduct(product);
          const isHydro = isHydroProduct(product);
          const isWaroc = isWarocqueanum(product);
          const isReg = isRegale(product);
          const isHG = isHolyGrail(product);
          const isLB = isLeatherBotanical(product);

          return (
            <a
              key={product.url}
              href={getProductUrl(product)}
              target="_blank"
              rel="noopener noreferrer"
              className={`group relative flex items-center gap-4 rounded-xl border bg-white/95 p-4 transition-all ${
                isSoldOut
                  ? "border-gray-200 opacity-60 cursor-not-allowed"
                  : isSoil || isTowel || isSocks || isHydro || isWaroc || isReg || isHG || isLB
                    ? "border-emerald-300 hover:-translate-y-0.5 hover:border-emerald-500 hover:shadow-md"
                    : "border-gray-200 hover:-translate-y-0.5 hover:border-emerald-400 hover:shadow-md"
              }`}
            >
              <div className={`flex items-center justify-center overflow-hidden rounded-xl border ${
                isSoil || isTowel || isSocks || isHydro || isWaroc || isReg || isHG || isLB
                  ? "h-24 w-24 border-emerald-200 bg-emerald-50/70"
                  : "h-20 w-20 border-emerald-100 bg-emerald-50"
              }`}>
                {productImage ? (
                  <img
                    src={productImage}
                    alt={product.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <span className="text-2xl">🌿</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-semibold leading-snug text-gray-900 line-clamp-2">{product.title}</p>
                {isSoil && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      観葉植物向けに通気性と排水性を重視したオリジナルブレンド用土。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">容量: 複数サイズ展開</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        6種天然素材
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        室内向け配合
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        化学肥料不使用
                      </span>
                    </div>
                  </>
                )}
                {isHydro && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      富士山溶岩石×ゼオライト配合のハイドロ・底面給水向け無機培地。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">容量: 2L / 粒サイズ: 3〜5mm</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        溶岩石×ゼオライト
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        肥料8〜9ヶ月分
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        ハイドロ対応
                      </span>
                    </div>
                  </>
                )}
                {isReg && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      横幅のある重厚なベルベット葉と白い葉脈のコントラスト。成熟するほど葉幅が増す。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">水苔植え・SELECT STOCK</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        大判ハート型葉
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        お得なセレクト株
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        希少コレクター種
                      </span>
                    </div>
                  </>
                )}
                {isLB && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      SISHICRAFT × tokyoplants。イタリアンレザーで一点一点手作業で仕立てた「革の植物」。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">受注生産・制作期間約1ヶ月</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        職人手作業
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        経年変化あり
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        水やり不要
                      </span>
                    </div>
                  </>
                )}
                {isHG && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      深みのある濃色葉と強く隆起した葉脈。光の角度でメタリック光沢が生まれる存在感。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">水苔植え・SELECT STOCK</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        ジュエルアロカシア
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        お得なセレクト株
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        希少コレクター種
                      </span>
                    </div>
                  </>
                )}
                {isWaroc && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      深緑のベルベット葉に白銀の葉脈。成熟するほど葉が伸び、垂れ下がる圧倒的な存在感。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">水苔植え・SELECT STOCK</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        Queen Anthurium
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        お得なセレクト株
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        希少コレクター種
                      </span>
                    </div>
                  </>
                )}
                {isTowel && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      希少植物のシルエットをモチーフにしたマイクロファイバータオル。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">サイズ: 約30cm × 20cm</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        マイクロファイバー
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        速乾・吸水
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        全8種
                      </span>
                    </div>
                  </>
                )}
                {isSocks && (
                  <>
                    <p className="mt-1 text-[13px] leading-relaxed text-gray-500">
                      モンステラの葉を編み込んだ、コーマコットンのユニセックスソックス。
                    </p>
                    <p className="mt-1 text-xs font-medium text-gray-500">サイズ: S/M（22〜25cm）・M/L（25〜28cm）</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        コーマコットン
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-[11px] font-semibold text-emerald-800">
                        ギフト対応
                      </span>
                    </div>
                  </>
                )}
                {product.price && (
                  <p className={`mt-2 text-xl font-extrabold tracking-tight ${
                    isSoldOut ? "text-red-500" : "text-emerald-700"
                  }`}>
                    {product.price}
                  </p>
                )}
              </div>
              {isSoldOut && (
                <span className="absolute top-2 right-2 rounded bg-gray-500 px-2 py-0.5 text-xs font-bold text-white">
                  SOLD OUT
                </span>
              )}
            </a>
          );
        })}
      </div>
    </section>
  );
}
