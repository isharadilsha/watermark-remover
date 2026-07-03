import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      "app": {
        "title": "WatermarkRemover",
        "badge": "AI-Powered Video Processing",
        "hero_title_part1": "Remove Video",
        "hero_title_part2": "Watermarks with",
        "hero_title_gradient": "AI Magic.",
        "hero_subtitle": "Professional-grade tool to automatically erase logos, text overlays, dates, and unwanted elements from your videos — powered by cutting-edge AI.",
        "pill1": "Lightning Fast",
        "pill2": "Pixel Perfect",
        "pill3": "4K & 8K Upscale",
        "preview_title": "Before / After",
        "before": "BEFORE",
        "after": "AFTER",
        "accuracy": "Accuracy",
        "processing": "Processing",
        "max_output": "Max Output"
      },
      "nav": {
        "home": "Home",
        "pricing": "Pricing",
        "sign_in": "Sign In",
        "sign_out": "Sign Out"
      },
      "auth": {
        "welcome": "Welcome Back",
        "subtitle": "Sign in to continue using WatermarkRemover AI.",
        "demo_login": "Demo Login (Bypass Google)"
      },
      "editor": {
        "title": "Select Watermark Area",
        "subtitle": "Draw a box over the watermark, then drag corners to resize or drag inside to move.",
        "processing_options": "Processing Options",
        "remove_watermark": "Remove Watermark",
        "remove_desc": "Remove the watermark, keep original resolution.",
        "remove_only": "Remove Only",
        "select_area": "Select Area First",
        "upscale_video": "Upscale Video",
        "upscale_desc": "Enhance resolution without removing anything.",
        "upscale_only": "Upscale Only",
        "remove_and_upscale": "Remove & Upscale",
        "both_desc": "Do both for the best possible result.",
        "process_both": "Process Both",
        "back": "Back",
        "clear_selection": "Clear Selection",
        "limit_reached": "You have reached your daily limit of 2 free videos. Please upgrade your plan to continue processing videos today."
      },
      "pricing": {
        "back": "Back to App",
        "title": "Upgrade Your Experience",
        "subtitle": "Unlock higher resolutions and unlimited processing.",
        "free_tier": "Free Tier",
        "free_price": "$0",
        "free_period": "/ forever",
        "basic_tier": "Basic Plan",
        "basic_price": "$6",
        "basic_period": "/ 30 days",
        "pro_tier": "Pro Plan",
        "pro_price": "$10",
        "pro_period": "/ 30 days",
        "current_plan": "Current Plan",
        "videos_per_day": "2 Videos per day",
        "unlimited_videos": "Unlimited Videos",
        "basic_removal": "Basic watermark removal",
        "adv_removal": "Advanced AI removal",
        "4k_upscale": "4K Upscale",
        "8k_upscale": "8K Upscale",
        "pay_success": "Payment successful! Your account has been upgraded."
      }
    }
  },
  si: {
    translation: {
      "app": {
        "title": "වෝටර්මාර්ක් රිමූවර්",
        "badge": "AI මගින් බලගැන්වෙන වීඩියෝ සැකසුම්",
        "hero_title_part1": "වීඩියෝ වල",
        "hero_title_part2": "වෝටර්මාර්ක් ඉවත් කරන්න",
        "hero_title_gradient": "AI මායාවෙන්.",
        "hero_subtitle": "ඔබගේ වීඩියෝ වලින් ලාංඡන, පෙළ, දිනයන් සහ අනවශ්‍ය දේවල් ස්වයංක්‍රීයව මකා දැමීම සඳහා වෘත්තීය මට්ටමේ මෙවලමක්.",
        "pill1": "අකුණු වේගය",
        "pill2": "පරිපූර්ණයි",
        "pill3": "4K සහ 8K ගුණාත්මක බව",
        "preview_title": "පෙර / පසු",
        "before": "පෙර",
        "after": "පසු",
        "accuracy": "නිරවද්‍යතාවය",
        "processing": "සැකසුම් වේගය",
        "max_output": "උපරිම ගුණාත්මක බව"
      },
      "nav": {
        "home": "මුල් පිටුව",
        "pricing": "මිල ගණන්",
        "sign_in": "ඇතුල් වන්න",
        "sign_out": "පිටවන්න"
      },
      "auth": {
        "welcome": "නැවතත් සාදරයෙන් පිළිගනිමු",
        "subtitle": "WatermarkRemover AI භාවිතා කිරීමට ඇතුල් වන්න.",
        "demo_login": "පරීක්ෂණ ඇතුල් වීම (Google නොමැතිව)"
      },
      "editor": {
        "title": "වෝටර්මාර්ක් ප්‍රදේශය තෝරන්න",
        "subtitle": "වෝටර්මාර්ක් එක මත කොටුවක් අඳින්න, ඉන්පසු ප්‍රමාණය වෙනස් කිරීමට කොන් අදින්න.",
        "processing_options": "සැකසුම් විකල්ප",
        "remove_watermark": "වෝටර්මාර්ක් ඉවත් කරන්න",
        "remove_desc": "මුල් විභේදනය තබා ගනිමින් වෝටර්මාර්ක් පමණක් ඉවත් කරන්න.",
        "remove_only": "ඉවත් කිරීම පමණක්",
        "select_area": "පළමුව ප්‍රදේශය තෝරන්න",
        "upscale_video": "වීඩියෝව Upscale කරන්න",
        "upscale_desc": "කිසිවක් ඉවත් නොකර විභේදනය වැඩි දියුණු කරන්න.",
        "upscale_only": "Upscale පමණක්",
        "remove_and_upscale": "ඉවත් කර Upscale කරන්න",
        "both_desc": "හොඳම ප්‍රතිඵලය සඳහා දෙකම කරන්න.",
        "process_both": "දෙකම කරන්න",
        "back": "ආපසු",
        "clear_selection": "තේරීම ඉවත් කරන්න",
        "limit_reached": "ඔබගේ දෛනික වීඩියෝ 2ක සීමාවට ළඟා වී ඇත. කරුණාකර පැකේජයක් මිලදී ගන්න."
      },
      "pricing": {
        "back": "යෙදුමට ආපසු",
        "title": "පැකේජය මිලදී ගන්න",
        "subtitle": "උසස් විභේදන සහ අසීමිත භාවිතය ලබා ගන්න.",
        "free_tier": "නොමිලේ",
        "free_price": "$0",
        "free_period": "/ සදහටම",
        "basic_tier": "මූලික සැලැස්ම",
        "basic_price": "$6",
        "basic_period": "/ දින 30ක්",
        "pro_tier": "ප්‍රෝ සැලැස්ම",
        "pro_price": "$10",
        "pro_period": "/ දින 30ක්",
        "current_plan": "ඔබගේ පැකේජය",
        "videos_per_day": "දිනකට වීඩියෝ 2ක්",
        "unlimited_videos": "අසීමිත වීඩියෝ",
        "basic_removal": "මූලික වෝටර්මාර්ක් ඉවත් කිරීම",
        "adv_removal": "උසස් AI ඉවත් කිරීම",
        "4k_upscale": "4K Upscale",
        "8k_upscale": "8K Upscale",
        "pay_success": "ගෙවීම සාර්ථකයි! ඔබගේ ගිණුම උත්ශ්‍රේණි කර ඇත."
      }
    }
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: "en", // default language
    fallbackLng: "en",
    interpolation: {
      escapeValue: false // react already safes from xss
    }
  });

export default i18n;
