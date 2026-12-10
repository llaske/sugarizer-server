// Escape a string so it is matched literally when used inside a RegExp
exports.escape = function(text) {
	return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};
