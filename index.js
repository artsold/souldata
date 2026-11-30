// Click a tag -> show only the mixes whose data-tags contain it.
// Click the same tag again -> show all mixes.
// Delegated, because the cloud is drawn after the Discogs data arrives.
$(document).on('click', '.tagcloud--item', function () {
	var tag = this.innerText.trim();
	var $item = $(this);
	var wasActive = $item.hasClass('active');

	$('.tagcloud--item').removeClass('active');
	if (wasActive) {
		$('.results .mix').show();
		return;
	}
	$item.addClass('active');

	$('.results .mix').each(function () {
		var tags = (this.dataset.tags || '').split('|');
		$(this).toggle(tags.indexOf(tag) !== -1);
	});
});
