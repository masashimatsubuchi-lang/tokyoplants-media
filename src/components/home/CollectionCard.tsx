"use client";

import { useState } from "react";
import homeImages from "@/data/home-images.json";
import type { OwnProduct } from "@/lib/homeStorefront";
import { trackEvent } from "@/lib/track";

type ImageInfo = { w: number; h: number; avif: boolean; small: { src: string; w: number; h: number; avif: boolean } };
const IMAGES: Record<string, ImageInfo | undefined> = homeImages;

// 写真の枠（正方形）の幅。カードの幅から左右の余白を引いたもの
const BOX_SIZES = ["(min-width: 768px) 276px", "(min-width: 640px) calc(58vw - 24px)", "calc(82vw - 24px)"];

/**
 * 写真を軽く出すための picture の中身。scripts/encode-home-images.sh が作った AVIF と小さいサイズ
 * （src/data/home-images.json）があれば使い、無ければ元の JPEG だけを出す。
 * 3倍密度のスマホは元の大きさ、PC・2倍密度の画面は小さいサイズを選ぶ。
 * 縦長の写真は枠より細く表示されるので、sizes も縦横比のぶん細くしてブラウザに伝える。
 */
function pictureSources(src: string) {
  const info = IMAGES[src];
  if (!info) return null;
  const r = Math.min(1, info.w / info.h);
  const sizes = BOX_SIZES.map((s) => {
    const [, media, width] = s.match(/^(\(.*\) )?(.*)$/)!;
    return `${media ?? ""}calc(${width.replace(/^calc/, "")} * ${r.toFixed(3)})`;
  }).join(", ");
  const avif = (jpg: string) => jpg.replace(/\.jpg$/, ".avif");
  const set = (toPath: (jpg: string) => string, useSmall: boolean, useLarge: boolean) =>
    [useSmall && `${toPath(info.small.src)} ${info.small.w}w`, useLarge && `${toPath(src)} ${info.w}w`].filter(Boolean).join(", ");
  return {
    sizes,
    // 元の大きさの AVIF が無いときは AVIF を使わない（小さい AVIF だけを渡すと、3倍密度の画面でも小さい方が選ばれ画質が落ちる）
    avifSrcSet: info.avif ? set(avif, info.small.avif, true) : null,
    jpgSrcSet: set((p) => p, true, true),
  };
}

// 自社商品のカード。Apple Storeの商品カードにならい、文字は種類・名前・一言・価格だけにして
// 写真を下半分に大きく置く。カードのどこを押してもECの商品ページへ行く。
//
// 種類違いのある商品は、写真の下で切り替えられる。
//   color: 色の丸をタップすると、その色の写真に切り替わる（タオル、SISHICRAFTの鉢植え／キーホルダー）
//   size:  容量のボタンで写真と価格が切り替わる（SOILの2L／10L）
// どちらも、別の商品ページに分かれている種類は切り替えるとリンク先も変わる。
// 切り替えのボタンは全面リンクの上に重ねて押せるようにしている。
export default function CollectionCard({
  product,
  priority = false,
}: {
  product: OwnProduct;
  priority?: boolean;
}) {
  const variants = product.variants ?? [];
  const [active, setActive] = useState(0);
  const variant = variants[active];
  const image = variant?.image ?? product.image;
  const alt = variant?.alt ?? product.alt;
  const price = variant?.price ?? product.price;
  const href = variant?.href ?? product.href;
  const sources = pictureSources(image);
  // クリスマスの配色（深い赤の地に金と白の文字）。product.theme で切り替える
  const xmas = product.theme === "christmas";

  // どの色・容量が見られているかを計測する。GA4に登録済みのカスタムディメンション placement に
  // 「collection-{商品}:{種類名}」の形で載せる（新しいディメンションの登録は管理者権限が要るため）
  const select = (i: number) => {
    setActive(i);
    if (i !== active) trackEvent("home_variant_select", { placement: `collection-${product.id}:${variants[i].name}` });
  };

  return (
    <article
      className={`group relative flex w-[82%] shrink-0 snap-start flex-col overflow-hidden rounded-[28px] shadow-[0_2px_12px_rgba(0,0,0,0.05)] transition-shadow duration-300 hover:shadow-[0_12px_36px_rgba(0,0,0,0.10)] sm:w-[58%] md:w-[300px] ${
        xmas ? "bg-[#7a1c24] bg-[radial-gradient(circle_at_18%_12%,rgba(255,255,255,0.10)_0_1.5px,transparent_2px),radial-gradient(circle_at_72%_28%,rgba(255,255,255,0.08)_0_1.5px,transparent_2px),radial-gradient(circle_at_40%_44%,rgba(255,255,255,0.07)_0_1px,transparent_1.5px)] bg-[length:90px_90px] text-white" : "bg-white"
      }`}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${product.name}をtokyoplantsのショップで見る`}
        className="absolute inset-0 z-0 rounded-[28px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16352A]"
      />
      <div className="pointer-events-none relative flex flex-1 flex-col">
        <div className="px-6 pt-7 md:px-7 md:pt-8">
          {product.badge && (
            <p
              className={`mb-2 inline-block rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold tracking-[0.14em] ${
                xmas ? "border-[#e2c17f]/60 text-[#e9cd8f]" : "border-[#2c6e52]/35 text-[#2c6e52]"
              }`}
            >
              {product.badge}
            </p>
          )}
          <p className={`text-[12px] font-semibold ${xmas ? "text-[#e9cd8f]" : "text-[#2c6e52]"}`}>
            {product.kind}
          </p>
          <h3 className="mt-2 text-[26px] font-semibold leading-[1.15] tracking-[-0.02em] xl:text-[24px]">
            {product.name}
          </h3>
          {product.catchCopy && (
            <p className="mt-3 text-balance text-[14px] font-semibold leading-snug [word-break:auto-phrase]">
              {product.catchCopy}
            </p>
          )}
          <p className={`mt-2 text-[14px] ${xmas ? "text-white/90" : "text-[#1d1d1f]"}`}>{price}</p>
        </div>

        {/* 写真はカードの下端に寄せ、文字の行数が違っても4枚の写真の位置が揃うようにする */}
        <div className="mt-auto px-3 pb-5 pt-6">
          <div className="relative mx-auto aspect-square w-full max-w-[380px]">
            {/* next/image は使わない（images.unoptimized のため srcset を組まない）。AVIF に対応しないブラウザは JPEG を読む */}
            <picture key={image}>
              {sources?.avifSrcSet && <source type="image/avif" srcSet={sources.avifSrcSet} sizes={sources.sizes} />}
              <img
                src={image}
                srcSet={sources?.jpgSrcSet}
                sizes={sources?.sizes}
                alt={alt}
                width={800}
                height={800}
                fetchPriority={priority && active === 0 ? "high" : undefined}
                decoding="async"
                className={
                  product.photo
                    ? "h-full w-full rounded-[20px] object-cover"
                    : "h-full w-full origin-bottom object-contain object-bottom transition-transform duration-500 group-hover:scale-[1.03]"
                }
              />
            </picture>
          </div>

          {/* 切り替えの行は、ボタンの無いカードにも同じ高さで空けておく（写真の位置を4枚で揃えるため） */}
          <div className="mt-4 flex h-[34px] items-center justify-center">
            {product.variantStyle === "size" && variants.length > 1 && (
              <div className="flex justify-center">
                <div
                  className={`pointer-events-auto relative z-10 inline-flex rounded-full p-1 ${xmas ? "bg-white/15" : "bg-[#f5f5f7]"}`}
                  role="group"
                  aria-label="容量"
                >
                  {variants.map((v, i) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() => select(i)}
                      aria-pressed={i === active}
                      className={`rounded-full px-4 py-1 text-[12px] font-semibold transition-colors focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16352A] ${
                        i === active
                          ? "bg-white text-[#1d1d1f] shadow-sm"
                          : xmas
                            ? "text-white/75 hover:text-white"
                            : "text-[#6e6e73] hover:text-[#1d1d1f]"
                      }`}
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {product.variantStyle === "color" && variants.length > 1 && (
              <div
                className="pointer-events-auto relative z-10 flex justify-center gap-2"
                role="group"
                aria-label={`カラー（全${variants.length}種）`}
              >
                {variants.map((v, i) => (
                  <button
                    key={v.name}
                    type="button"
                    onClick={() => select(i)}
                    aria-pressed={i === active}
                    aria-label={v.name}
                    title={v.name}
                    // 選択中の色は外側に細い輪をつける（Apple Storeの色選びと同じ見せ方）。
                    // 丸は22pxのまま、before で上下左右に押せる範囲を足して指で押しやすくする（丸どうしの隙間で左右に分け合う）
                    className={`relative flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full transition before:absolute before:-inset-x-[4px] before:-inset-y-[11px] before:content-[''] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#16352A] ${
                      i === active
                        ? "ring-[1.5px] ring-[#1d1d1f] ring-offset-2"
                        : "hover:ring-1 hover:ring-black/25 hover:ring-offset-2"
                    }`}
                  >
                    <span
                      className="h-full w-full rounded-full ring-1 ring-inset ring-black/15"
                      style={{ background: v.color }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
