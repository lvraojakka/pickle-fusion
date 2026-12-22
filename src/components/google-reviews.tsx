"use client";

const GOOGLE_REVIEWS_URL =
  "https://www.google.com/search?q=pickle+fusion+vijayawada+reviews#lrd=0x3a35ef567ab71b65:0x648cd2d5354f2d41,1,,,,";

type GoogleReview = {
  name: string;
  rating: number;
  date: string;
  text: string;
};

const reviews: GoogleReview[] = [
    {
    name: "Hari Pavan P",
    rating: 5,
    date: "a day ago",
    text: "Excellent taste and flavour from this company is wonderful. I purchased and tasted Prawns pickle and gongura chicken.",
  }, 
   {
    name: "Tama Naga Durga",
    rating: 5,
    date: "a day ago",
    text: "I have tasted the pickles and the taste was very good and amazing, if you are missing the taste of home-cooked pickles, just go for it as it is worth it.",
  }, 
   {
    name: "nikhil valugonda",
    rating: 5,
    date: "4 days ago",
    text: "I ordered pickles from them. I love in London. The packing was good and taste was good as well.i recommend this store.",
  }, 
    {
    name: "sai lokesh",
    rating: 5,
    date: "4 days ago",
    text: "Tastes just like homemade! I’ve tried several brands over the years, but nothing comes close to the authenticity of pickle fusion . The aroma when you open the jar, the quality of the ingredients, and the exact blend of tanginess and spice hit all the right nostalgic notes. It doesn't taste mass-produced at all—it tastes like it was made in small batches with love. Paired it with parathas/dal-chawal today and it made my whole week. Definitely reordering!.",
  }, 
  {
    name: "Mubeena Shaik",
    rating: 5,
    date: "6 days ago",
    text: "Tasty and so spicy never except that much of taste.must buy one.😍",
  },
  {
    name: "Nagarjun Reddy",
    rating: 5,
    date: "a week ago",
    text: "Super taste madam....homely pickels la unai....asala expect cheyaledhu intha taste untai ani...🙂🙂....chicken pickle super madam.....anni chala bagunai madam",
  },  {
    name: "chintu jash",
    rating: 5,
    date: "6 days ago",
    text: "Boneless chicken is super tasty and yummy—a must-buy for spicy food lovers!",
  },
      {
    name: "Yenugula Syavanth",
    rating: 5,
    date: "2 weeks ago",
    text: "I Truly recommend 🐔chicken pickle it’s very tasty. Worth Buying 🤩",
  },
  {
    name: "Sri Teja",
    rating: 4,
    date: "20 hours ago",
    text: "I really loved the chicken pickle from Pickle Fusion! The taste was fantastic, with the perfect blend of spices and rich flavour. A great choice for anyone who loves spicy pickles. Looking forward to ordering again!",
  },
  {
    name: "Jyostna Rani",
    rating: 5,
    date: "a week ago",
    text: "Absolutely loved these homemade pickles! 😍 Authentic taste, perfect spices, and amazing flavor. A must-try! ❤️😋",
  },
  {
    name: "sweeny eate",
    rating: 5,
    date: "a week ago",
    text: "I have never tired pickles with chicken and shrimp , but after my cousin started her business I really wanted to try. I live in USA, I made her send those pickles from India to USA. I got chicken and shrimp both pickles. There were so good, already done with chicken pickle. I would Definitely recommend to try and you’ll love it.",
  },
  {
    name: "Loka",
    rating: 5,
    date: "a week ago",
    text: "Amazing experience with Pickle Fusion! Ordered Chicken and Prawns pickle - both are super tasty, homemade with great quality. Totally matches their tagline Taste Where Spice Meets Bits Will definitely order again! 🍗🍤,",
  },
  {
    name: "nagalakshmi dasari",
    rating: 5,
    date: "a day ago",
    text: "WOW ! what a fantastic taste Fusion pickle is truly a flavour bomb! Every bite is full of delicious taste and amazing spices. Loved the unique combination and yummy flavour .⭐⭐⭐⭐⭐ Must try for all pickle lovers😘😘",
  },
  {
    name: "Hemalathadevi Sujatha",
    rating: 5,
    date: "a week ago",
    text: "Absolutely delicious Chicken Pickle! The taste is amazing, with perfectly balanced spices and authentic homemade flavour",
  },
  {
    name: "yogi chadaram",
    rating: 5,
    date: "a week ago",
    text: "It's so good and very very #TASTY_YUMMY please order and delicious pickle 🥒",
  }
];

function ReviewCard({ review }: { review: GoogleReview }) {
  return (
    <article className="pf-review-card">
      <div className="pf-review-top">
        <div className="pf-review-avatar">
          {review.name.charAt(0).toUpperCase()}
        </div>

        <div className="pf-review-user">
          <strong>{review.name}</strong>

          <div className="pf-review-meta">
            <span className="pf-review-stars">
              {"★".repeat(review.rating)}
              <span className="pf-review-empty-stars">
                {"★".repeat(5 - review.rating)}
              </span>
            </span>

            <span>{review.date}</span>
          </div>
        </div>

        <span className="pf-review-google-g">G</span>
      </div>

      <p>{review.text}</p>
    </article>
  );
}

export default function GoogleReviews() {
  return (
    <section className="pf-reviews-section">
      <div className="wrap">
        <div className="pf-reviews-layout">
          {/* GOOGLE RATING SUMMARY */}
          <div className="pf-reviews-summary">
            <div className="pf-google-brand">
              <span className="pf-google-word">
                <span>G</span>
                <span>o</span>
                <span>o</span>
                <span>g</span>
                <span>l</span>
                <span>e</span>
              </span>

              <span className="pf-google-reviews-label">
                Reviews <span>★</span>
              </span>
            </div>

            <div className="pf-summary-stars">★★★★★</div>

            <div className="pf-summary-rating">5.0/5</div>

            <p>from 36 Google reviews</p>
          </div>

          {/* MANUAL GOOGLE REVIEW CARDS */}
          <div className="pf-reviews-content">
            <div className="pf-reviews-track-wrapper">
              <div className="pf-reviews-track">
                {[0, 1].map((group) => (
                  <div
                    className="pf-reviews-group"
                    key={group}
                    aria-hidden={group === 1}
                  >
                    {reviews.map((review, index) => (
                      <ReviewCard key={`${group}-${index}`} review={review} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* WRITE GOOGLE REVIEW BUTTON */}
        <div className="pf-review-action">
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="pf-write-review"
          >
            <span className="pf-button-google-g">G</span>
            Write a Google Review ↗
          </a>
        </div>
      </div>
    </section>
  );
}
