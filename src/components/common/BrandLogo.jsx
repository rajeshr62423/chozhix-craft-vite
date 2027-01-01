import React from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../../constants/brand";
import logoMark from "../../assets/logo-mark.png";

/**
 * Chozhix-Craft official brand emblem mark.
 */
export function ChozhixMark({ size = 34, variant = "dark", className = "" }) {
  const isLight = variant === "light";

  if (isLight) {
    return (
      <span
        style={{ width: size, height: size }}
        className={`inline-flex shrink-0 items-center justify-center rounded-[10px] bg-[#FFFFFF] p-1 ${className}`}
      >
        <img
          src={logoMark}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-contain"
          draggable={false}
        />
      </span>
    );
  }

  return (
    <img
      src={logoMark}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain ${className}`}
      draggable={false}
    />
  );
}

export function BrandLogo({
  variant = "dark",
  layout = "horizontal",
  size = "md",
  to = "/",
  asLink = true,
  subtitle = null,
  className = "",
}) {
  const isLight = variant === "light";
  const markSize = size === "sm" ? 28 : size === "lg" ? 44 : 34;
  const textSize = size === "sm" ? "text-[14px]" : size === "lg" ? "text-[20px]" : "text-[15px]";

  const content = (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <ChozhixMark size={markSize} variant={variant} />
      {layout === "horizontal" && (
        <span className="flex flex-col leading-none">
          <span className={`tracking-[-0.02em] ${textSize} ${isLight ? "text-[#FFFFFF]" : "text-[#090909]"}`}>
            <span className="font-bold">Chozhix</span>
            <span className={`font-medium ${isLight ? "text-[#BCBCBC]" : "text-[#888888]"}`}>-Craft</span>
          </span>
          {subtitle && (
            <span className={`mt-1 text-[10px] font-medium tracking-wide ${isLight ? "text-[#888888]" : "text-[#888888]"}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!asLink) return content;

  return (
    <Link to={to} aria-label={`${BRAND.name} home`} className="inline-flex items-center focus-visible:rounded-[6px]">
      {content}
    </Link>
  );
}

export default BrandLogo;
