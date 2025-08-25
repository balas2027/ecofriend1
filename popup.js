// Popup script for EcoChoice extension

class PopupManager {
  constructor() {
    this.loadingElement = document.getElementById("loading");
    this.noProductElement = document.getElementById("no-product");
    this.analysisResultElement = document.getElementById("analysis-result");
    this.refreshBtn = document.getElementById("refresh-btn");

    this.init();
  }

  init() {
    this.loadAnalysis();
    this.setupEventListeners();
  }

  setupEventListeners() {
    this.refreshBtn.addEventListener("click", () => {
      this.refreshAnalysis();
    });
  }

  async loadAnalysis() {
    try {
      // Check for recent analysis first
      const result = await this.getStoredAnalysis();

      if (result && this.isRecentAnalysis(result.timestamp)) {
        this.displayAnalysis(result);
      } else {
        // Try to get current tab and trigger new analysis
        await this.triggerNewAnalysis();
      }
    } catch (error) {
      console.error("Error loading analysis:", error);
      this.showNoProduct();
    }
  }

  async getStoredAnalysis() {
    return new Promise((resolve) => {
      chrome.storage.local.get(["lastAnalysis"], (data) => {
        resolve(data.lastAnalysis);
      });
    });
  }

  async getCurrentTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        resolve(tabs[0]);
      });
    });
  }

  isRecentAnalysis(timestamp) {
    // Consider analysis recent if it's within 5 minutes
    return timestamp && Date.now() - timestamp < 5 * 60 * 1000;
  }

  isProductPage(url) {
    return (
      url &&
      ((url.includes("amazon.") && url.includes("/dp/")) ||
        (url.includes("flipkart.com") && url.includes("/p/")))
    );
  }

  async triggerNewAnalysis() {
    try {
      const tab = await this.getCurrentTab();

      if (!this.isProductPage(tab.url)) {
        this.showNoProduct();
        return;
      }

      // Inject content script if needed and trigger analysis
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content.js"],
      });

      // Wait a bit for content script to analyze
      setTimeout(async () => {
        const result = await this.getStoredAnalysis();
        if (result) {
          this.displayAnalysis(result);
        } else {
          this.showNoProduct();
        }
      }, 2000);
    } catch (error) {
      console.error("Error triggering new analysis:", error);
      this.showNoProduct();
    }
  }

  async refreshAnalysis() {
    this.showLoading();

    try {
      const tab = await this.getCurrentTab();

      if (!this.isProductPage(tab.url)) {
        this.showNoProduct();
        return;
      }

      // Clear old analysis
      await chrome.storage.local.remove(["lastAnalysis"]);

      // Trigger fresh analysis
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // Force re-analysis by creating new ProductExtractor
          if (
            window.location.pathname.includes("/dp/") ||
            window.location.pathname.includes("/p/")
          ) {
            new ProductExtractor();
          }
        },
      });

      // Wait for analysis to complete
      setTimeout(async () => {
        const result = await this.getStoredAnalysis();
        if (result) {
          this.displayAnalysis(result);
        } else {
          this.showNoProduct();
        }
      }, 3000);
    } catch (error) {
      console.error("Error refreshing analysis:", error);
      this.showNoProduct();
    }
  }

  showLoading() {
    this.loadingElement.style.display = "block";
    this.noProductElement.style.display = "none";
    this.analysisResultElement.style.display = "none";
  }

  showNoProduct() {
    this.loadingElement.style.display = "none";
    this.noProductElement.style.display = "block";
    this.analysisResultElement.style.display = "none";
  }

  displayAnalysis(result) {
    this.loadingElement.style.display = "none";
    this.noProductElement.style.display = "none";
    this.analysisResultElement.style.display = "block";

    // Update status card
    const statusCard = document.getElementById("status-card");
    const ratingEmoji = document.getElementById("rating-emoji");
    const ratingText = document.getElementById("rating-text");
    const ratingDescription = document.getElementById("rating-description");

    // Set status card class based on rating
    statusCard.className = "status-card";
    if (result.analysis.rating === "Eco-Friendly") {
      statusCard.classList.add("eco-friendly");
    } else if (result.analysis.rating === "Moderate") {
      statusCard.classList.add("moderate");
    } else {
      statusCard.classList.add("not-eco-friendly");
    }

    ratingEmoji.textContent = result.analysis.emoji;
    ratingText.textContent = result.analysis.rating;
    ratingDescription.textContent = result.analysis.description;

    // Update product info
    const productTitle = document.getElementById("product-title");
    const timestamp = document.getElementById("timestamp");

    productTitle.textContent = result.productTitle;
    timestamp.textContent = `Analyzed: ${new Date(
      result.timestamp
    ).toLocaleString()}`;

    // Update alternatives
    this.displayAlternatives(result.alternatives);
  }

  displayAlternatives(alternatives) {
    const alternativesList = document.getElementById("alternatives-list");
    alternativesList.innerHTML = "";

    if (!alternatives || alternatives.length === 0) {
      alternativesList.innerHTML =
        '<p style="text-align: center; color: #666;">No alternatives found</p>';
      return;
    }

    alternatives.forEach((alternative) => {
      const item = document.createElement("div");
      item.className = "alternative-item";
      item.innerHTML = `
        <div class="alternative-name">${alternative.name}</div>
        <a href="${alternative.url}" target="_blank" class="alternative-link">View →</a>
      `;

      // Add click handler to open link
      item.addEventListener("click", (e) => {
        if (e.target.tagName !== "A") {
          window.open(alternative.url, "_blank");
        }
      });

      alternativesList.appendChild(item);
    });
  }

  formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return date.toLocaleDateString();
  }
}

// Initialize popup when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  new PopupManager();
});

// Handle extension icon click analytics
chrome.runtime.onMessage?.addListener((request, sender, sendResponse) => {
  if (request.action === "popupOpened") {
    console.log("EcoChoice popup opened");
  }
});
