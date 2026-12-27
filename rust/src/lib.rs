#![doc = include_str!("../README.md")]
#![warn(missing_docs)]

mod config;
mod error;
mod finglish;
mod letters;
mod model;
mod slug;

pub use config::{SluggableConfig, SluggableServiceProvider, configure, settings_using};
pub use error::Error;
pub use model::{SlugOptions, SlugText};
pub use slug::{Style, finglish, slug};
