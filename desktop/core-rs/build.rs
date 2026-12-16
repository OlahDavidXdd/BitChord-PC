fn main() {
    // napi-rs resolves Node-API symbols dynamically on Windows.
    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() != Ok("windows") {
        napi_build::setup();
    }
}
