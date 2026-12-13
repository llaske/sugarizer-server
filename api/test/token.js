//During the test the env variable is set to test
process.env.NODE_ENV = 'test';

//Require the dev-dependencies
var server = require('../../sugarizer.js');
var chai = require('chai');
var chaiHttp = require('chai-http');
var jwt = require('jwt-simple');
var settings = require('../../config/settings').load();
var timestamp = +new Date();

//init server
chai.use(chaiHttp);
chai.should();

// Users used to check that a token only works for the user it was issued for
var fakeUser = {
	'admin': '{"name":"TokenAdmin_' + (timestamp.toString()) + '","password":"pokemon","language":"en","role":"admin"}',
	'student1': '{"name":"TokenStudent1_' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"student","password":"pass","language":"en"}',
	'student2': '{"name":"TokenStudent2_' + (timestamp.toString()) + '","color":{"stroke":"#FF0000","fill":"#0000FF"},"role":"student","password":"pass","language":"en"}'
};

// Report a failed check to mocha instead of throwing it from the response callback
function check(done, test) {
	return function(err, res) {
		try {
			test(res);
			done();
		} catch (e) {
			done(e);
		}
	};
}

function signupAndLogin(name, callback) {
	chai.request(server)
		.post('/auth/signup')
		.send({
			"user": fakeUser[name]
		})
		.end(() => {
			chai.request(server)
				.post('/auth/login')
				.send({
					"user": fakeUser[name]
				})
				.end((err, res) => {
					fakeUser[name] = res.body;
					callback();
				});
		});
}

function getUser(uid, token, key) {
	return chai.request(server)
		.get('/api/v1/users/' + uid)
		.set('x-access-token', token)
		.set('x-key', key);
}

describe('Access token', function() {

	before((done) => {

		//delay for db connection for establish
		setTimeout(function() {
			signupAndLogin('admin', () => {
				signupAndLogin('student1', () => {
					signupAndLogin('student2', done);
				});
			});
		}, 400);
	});

	describe('/POST auth/login', () => {
		it('it should return a token that names the user it was issued for', () => {
			var decoded = jwt.decode(fakeUser.student1.token, settings.security.secret);
			decoded.should.have.property('sub').eql(fakeUser.student1.user._id);
		});
	});

	describe('/GET users/:uid', () => {
		it('it should accept a token with the x-key of its own user', (done) => {
			getUser(fakeUser.student1.user._id, fakeUser.student1.token, fakeUser.student1.user._id).end(check(done, (res) => {
				res.should.have.status(200);
				res.body.should.have.property('_id').eql(fakeUser.student1.user._id);
			}));
		});

		it('it should accept a token and x-key sent in the query string', (done) => {
			chai.request(server)
				.get('/api/v1/users/' + fakeUser.student1.user._id + '?access_token=' + fakeUser.student1.token + '&x_key=' + fakeUser.student1.user._id)
				.end(check(done, (res) => {
					res.should.have.status(200);
				}));
		});

		it('it should refuse a token with the x-key of another student', (done) => {
			getUser(fakeUser.student2.user._id, fakeUser.student1.token, fakeUser.student2.user._id).end(check(done, (res) => {
				res.should.have.status(401);
				res.body.should.have.property('code').eql(4);
			}));
		});

		it('it should refuse a student token with the x-key of an admin', (done) => {
			chai.request(server)
				.get('/api/v1/users/')
				.set('x-access-token', fakeUser.student1.token)
				.set('x-key', fakeUser.admin.user._id)
				.end(check(done, (res) => {
					res.should.have.status(401);
					res.body.should.have.property('code').eql(4);
				}));
		});

		it('it should still accept a token issued before tokens named their user', (done) => {
			var oldToken = jwt.encode({
				partial: false,
				exp: Date.now() + 60000
			}, settings.security.secret);
			getUser(fakeUser.student1.user._id, oldToken, fakeUser.student1.user._id).end(check(done, (res) => {
				res.should.have.status(200);
			}));
		});

		it('it should still refuse an expired token', (done) => {
			var expiredToken = jwt.encode({
				partial: false,
				exp: Date.now() - 1000,
				sub: fakeUser.student1.user._id
			}, settings.security.secret);
			getUser(fakeUser.student1.user._id, expiredToken, fakeUser.student1.user._id).end(check(done, (res) => {
				res.should.have.status(400);
				res.body.should.have.property('code').eql(3);
			}));
		});
	});

	after((done) => {
		chai.request(server)
			.delete('/api/v1/users/' + fakeUser.student1.user._id)
			.set('x-access-token', fakeUser.admin.token)
			.set('x-key', fakeUser.admin.user._id)
			.end((err, res) => {
				res.should.have.status(200);
				chai.request(server)
					.delete('/api/v1/users/' + fakeUser.student2.user._id)
					.set('x-access-token', fakeUser.admin.token)
					.set('x-key', fakeUser.admin.user._id)
					.end((err, res) => {
						res.should.have.status(200);
						chai.request(server)
							.delete('/api/v1/users/' + fakeUser.admin.user._id)
							.set('x-access-token', fakeUser.admin.token)
							.set('x-key', fakeUser.admin.user._id)
							.end((err, res) => {
								res.should.have.status(200);
								done();
							});
					});
			});
	});
});
