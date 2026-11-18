import { Bell, Download, ExternalLink, Eye, ShoppingBag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "./ui/dialog";
import { EmailDownloadDialog } from "./EmailDownloadDialog";
import { BuyDialog } from "./BuyDialog";
import { WaitlistForm } from "./WaitlistForm";
import { WhatsAppResourceGate, type GatedResource } from "./WhatsAppResourceGate";
import { formatPrice, isLaunchOffer, isSoldOut, type StorePrice } from "@/lib/store";

export interface Product {
    id: string;
    title: string;
    description: string;
    gumroadUrl?: string;
    downloadUrl?: string;
    previewUrl?: string;
    tag: string;
    image?: string;
    /** Matches a row in the products table; enables direct Paystack checkout. */
    slug?: string;
    /**
     * Pre-launch terms. When set and the store has no offer for this product,
     * the card collects waitlist emails instead of taking payment. Used for
     * wording only — the store is the authority on price once it goes on sale.
     */
    waitlist?: {
        launchPriceCents: number;
        launchQuantity: number;
        currency: string;
    };
    /** A free resource unlocked by leaving a WhatsApp number. */
    whatsappResource?: GatedResource;
}

interface ProductCardProps {
    product: Product;
    /** Live pricing, when this product is on sale through the store. */
    price?: StorePrice;
    /**
     * Whether store offers loaded successfully. A missing offer only means
     * "not on sale yet" when the lookup worked; after a failed lookup the card
     * must not fall into waitlist mode for a product that may well be on sale.
     */
    storeReady?: boolean;
}

const getTagStyles = (tag: string) => {
    const baseStyle = "backdrop-blur-md shadow-sm border font-semibold";
    switch (tag.toLowerCase()) {
        case "ebook":
            return `${baseStyle} bg-gradient-to-r from-violet-500/90 to-fuchsia-500/90 text-white border-white/20 dark:border-white/10`;
        case "free workbook":
        case "free starter kit":
        case "free pdf guide":
            return `${baseStyle} bg-gradient-to-r from-emerald-500/90 to-teal-500/90 text-white border-white/20 dark:border-white/10`;
        case "notion template":
            return `${baseStyle} bg-gradient-to-r from-orange-500/90 to-rose-500/90 text-white border-white/20 dark:border-white/10`;
        case "interactive workbook":
            return `${baseStyle} bg-gradient-to-r from-red-600/90 to-rose-600/90 text-white border-white/20 dark:border-white/10`;
        default:
            return `${baseStyle} bg-background/80 text-foreground border-border/50`;
    }
};

export const ProductCard = ({ product, price, storeReady = false }: ProductCardProps) => {
    // Sell directly through Paystack once the product is priced and active;
    // until then the existing Gumroad link keeps working.
    const canBuyDirect = Boolean(product.slug && price && price.price_cents > 0);
    const launch = isLaunchOffer(price);
    const soldOut = isSoldOut(price);
    const onWaitlist = Boolean(product.waitlist && product.slug && storeReady && !price);

    return (
        <Card className="group relative overflow-hidden hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 border-border/50 bg-card h-full flex flex-col hover:border-primary/50">
            {/* Image or Gradient Placeholder */}
            <div className="relative w-full aspect-video overflow-hidden bg-muted">
                {product.image ? (
                    <img 
                        src={product.image} 
                        alt={product.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />
                ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary/5 via-primary/10 to-background flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
                        <ShoppingBag className="h-12 w-12 text-primary/20" />
                    </div>
                )}
                <div className="absolute top-2 right-2">
                    <Badge className={getTagStyles(product.tag)}>
                        {product.tag}
                    </Badge>
                </div>
            </div>

            <CardHeader className="p-4 md:p-6 flex-grow">
                <CardTitle className="text-lg md:text-xl group-hover:text-primary transition-colors leading-tight">
                    {product.title}
                </CardTitle>
                <CardDescription className="text-sm line-clamp-2 mt-2">
                    {product.description}
                </CardDescription>
            </CardHeader>

            <CardContent className="p-4 md:p-6 pt-0 mt-auto">
                <div className="flex flex-col gap-3">
                    {canBuyDirect && (
                        <BuyDialog
                            slug={product.slug!}
                            title={product.title}
                            priceCents={price!.price_cents}
                            currency={price!.currency}
                            delivery={price!.delivery}
                        >
                            <Button
                                variant="default"
                                className="w-full gap-2 shadow-md hover:shadow-lg transition-all"
                            >
                                <span className="truncate">
                                    Buy for {formatPrice(price!.price_cents, price!.currency)}
                                </span>
                                <ShoppingBag aria-hidden="true" className="h-4 w-4 flex-shrink-0" />
                            </Button>
                        </BuyDialog>
                    )}

                    {launch && price && (
                        <p className="text-xs font-semibold text-center text-foreground">
                            Launch price &middot; {price.launch_remaining} of {price.launch_quantity} spots left
                        </p>
                    )}

                    {onWaitlist && product.waitlist && (
                        <>
                            <Dialog>
                                <DialogTrigger asChild>
                                    <Button
                                        variant="default"
                                        className="w-full gap-2 shadow-md hover:shadow-lg transition-all"
                                    >
                                        <span className="truncate">Join the waitlist</span>
                                        <Bell aria-hidden="true" className="h-4 w-4 flex-shrink-0" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>{product.title} is coming soon</DialogTitle>
                                        <DialogDescription>
                                            Launch price{" "}
                                            {formatPrice(product.waitlist.launchPriceCents, product.waitlist.currency)}{" "}
                                            for the first {product.waitlist.launchQuantity} buyers. Join the waitlist
                                            to hear the moment it opens.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="pt-2">
                                        <WaitlistForm productSlug={product.slug!} autoFocus />
                                    </div>
                                </DialogContent>
                            </Dialog>
                            <p className="text-xs font-semibold text-center text-foreground">
                                Coming soon &middot;{" "}
                                {formatPrice(product.waitlist.launchPriceCents, product.waitlist.currency)} for
                                the first {product.waitlist.launchQuantity}
                            </p>
                        </>
                    )}

                    {soldOut && (
                        <Button variant="outline" className="w-full" disabled>
                            Launch spots sold out
                        </Button>
                    )}

                    {!canBuyDirect && !soldOut && product.gumroadUrl && (
                        <Button
                            variant="default"
                            className="w-full gap-2 shadow-md hover:shadow-lg transition-all"
                            asChild
                        >
                            <a href={product.gumroadUrl} target="_blank" rel="noopener noreferrer">
                                <span className="truncate">Get on Gumroad</span>
                                <ExternalLink className="h-4 w-4 flex-shrink-0" />
                            </a>
                        </Button>
                    )}

                    {product.whatsappResource && (
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button
                                    variant="default"
                                    className="w-full gap-2 shadow-md hover:shadow-lg transition-all bg-foreground text-background hover:bg-foreground/90"
                                >
                                    <span className="truncate">Get it free</span>
                                    <Download aria-hidden="true" className="h-4 w-4 flex-shrink-0" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="w-[calc(100%-2rem)] sm:max-w-md max-h-[90vh] overflow-y-auto">
                                <DialogHeader>
                                    <DialogTitle>{product.title}</DialogTitle>
                                    <DialogDescription>
                                        Free. Leave your WhatsApp number to download it.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="pt-2">
                                    <WhatsAppResourceGate
                                        resource={product.whatsappResource}
                                        source="resources"
                                        autoFocus
                                    />
                                </div>
                            </DialogContent>
                        </Dialog>
                    )}

                    {product.downloadUrl && (
                        <EmailDownloadDialog product={product}>
                            <Button
                                variant="default"
                                className="w-full gap-2 shadow-md hover:shadow-lg transition-all bg-foreground text-background hover:bg-foreground/90"
                            >
                                <span className="truncate">Download Free</span>
                                <ExternalLink className="h-4 w-4 flex-shrink-0" />
                            </Button>
                        </EmailDownloadDialog>
                    )}

                    {product.previewUrl && (
                        <Button
                            variant="outline"
                            className="w-full gap-2 hover:bg-primary/5"
                            asChild
                        >
                            <a href={product.previewUrl} target="_blank" rel="noopener noreferrer">
                                <span className="truncate">Live Preview</span>
                                <Eye className="h-4 w-4 flex-shrink-0" />
                            </a>
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
