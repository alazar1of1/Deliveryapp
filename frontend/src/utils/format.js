export const resolveImageUrl = (image) => {
  if (!image) return '/images/products/groceries.svg';
  if (image.startsWith('http://') || image.startsWith('https://') || image.startsWith('/')) {
    return image;
  }
  return `/${image}`;
};

export const formatPrice = (amount) => {
  return `$${Number(amount || 0).toFixed(2)}`;
};
